const prisma = require("../config/prisma");
const {
  CANCELLABLE_STATUSES,
  cancelOrderInTransaction,
} = require("../services/order.service");

// What to load for each order item so customers can see
// the product they bought (name, image, size)
const ORDER_ITEMS_INCLUDE = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: true,
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      variant: true,
    },
  },
  address: true,
  payment: true,
};

// Thrown inside the order transaction when stock ran out
// between the check and the update (e.g. two customers
// buying the last item at the same time)
class OutOfStockError extends Error {}

const createOrder = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { addressId, paymentMethod } = req.body;
    const isCashOnDelivery = paymentMethod === "COD";

    // 1. Check that the address belongs to the logged-in user
    const address = await prisma.address.findFirst({
      where: {
        id: addressId,
        userId,
      },
    });

    if (!address) {
      return res.status(404).json({
        message: "Address not found",
      });
    }

    // 2. Get the user's cart with its items
    const cart = await prisma.cart.findUnique({
      where: {
        userId,
      },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
    });

    // 3. Make sure the cart exists and has items
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        message: "Cart is empty",
      });
    }

    // 4. Check stock and calculate total
    let totalAmount = 0;

    for (const item of cart.items) {
      if (item.quantity > item.variant.stock) {
        return res.status(400).json({
          message: `Insufficient stock for ${item.product.name} (${item.variant.quantity})`,
        });
      }

      totalAmount += Number(item.variant.price) * item.quantity;
    }

    // 5. Create order and order items inside a transaction
    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          userId,
          addressId,
          totalAmount,
          // Cash on delivery needs no online payment, so the order
          // is confirmed straight away. Online orders wait for payment.
          status: isCashOnDelivery ? "CONFIRMED" : "PENDING",
          ...(isCashOnDelivery && {
            payment: {
              create: {
                amount: totalAmount,
                method: "COD",
                status: "PENDING",
              },
            },
          }),
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.variant.price,
            })),
          },
        },
        include: ORDER_ITEMS_INCLUDE,
      });

      // 6. Reduce stock, only if enough is still available.
      // The "stock >= quantity" condition is checked by the
      // database at update time, so stock can never go negative.
      for (const item of cart.items) {
        const updated = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            stock: {
              gte: item.quantity,
            },
          },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });

        if (updated.count === 0) {
          // Rolls back the whole transaction (order not created)
          throw new OutOfStockError(
            `Insufficient stock for ${item.product.name} (${item.variant.quantity})`
          );
        }
      }

      // 7. Clear the cart
      await tx.cartItem.deleteMany({
        where: {
          cartId: cart.id,
        },
      });

      return newOrder;
    });

    return res.status(201).json({
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Create order error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

const getOrders = async (req, res) => {
    try {
      const userId = req.user.userId;
  
      const orders = await prisma.order.findMany({
        where: {
          userId,
          hiddenByCustomer: false,
        },
        orderBy: {
          createdAt: "desc",
        },
        include: ORDER_ITEMS_INCLUDE,
      });
  
      return res.status(200).json({
        message: "Orders fetched successfully",
        orders,
      });
    } catch (error) {
      console.error("Get orders error:", error);
  
      return res.status(500).json({
        message: "Something went wrong",
      });
    }
  };

  const getOrderById = async (req, res) => {
    try {
      const userId = req.user.userId;
      const orderId = Number(req.params.id);
  
      if (!Number.isInteger(orderId) || orderId < 1) {
        return res.status(400).json({
          message: "Invalid order ID",
        });
      }
  
      const order = await prisma.order.findFirst({
        where: {
          id: orderId,
          userId,
          hiddenByCustomer: false,
        },
        include: ORDER_ITEMS_INCLUDE,
      });
  
      if (!order) {
        return res.status(404).json({
          message: "Order not found",
        });
      }
  
      return res.status(200).json({
        message: "Order fetched successfully",
        order,
      });
    } catch (error) {
      console.error("Get order by ID error:", error);
  
      return res.status(500).json({
        message: "Something went wrong",
      });
    }
  };

// =====================================
// CANCEL ORDER (CUSTOMER)
// Allowed until the order is shipped.
// =====================================

const cancelOrder = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
        hiddenByCustomer: false,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        message:
          order.status === "CANCELLED"
            ? "Order is already cancelled"
            : `Order is already ${order.status.toLowerCase()} and can no longer be cancelled`,
      });
    }

    const cancelledOrder = await prisma.$transaction((tx) =>
      cancelOrderInTransaction(tx, orderId, order.status)
    );

    if (!cancelledOrder) {
      return res.status(409).json({
        message:
          "Your order was just updated. Please refresh and try again.",
      });
    }

    const refundDue =
      cancelledOrder.payment?.status === "REFUND_PENDING";

    return res.status(200).json({
      message: refundDue
        ? "Order cancelled. Your refund will be processed within 5-7 working days."
        : "Order cancelled successfully.",
      order: cancelledOrder,
    });
  } catch (error) {
    console.error("Cancel order error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// =====================================
// REMOVE ORDER FROM CUSTOMER'S LIST
// Only cancelled orders. The order is kept in the
// database for admin records, just hidden from the customer.
// =====================================

const removeOrder = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
        hiddenByCustomer: false,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (order.status !== "CANCELLED") {
      return res.status(400).json({
        message: "Only cancelled orders can be removed. Cancel the order first.",
      });
    }

    await prisma.order.update({
      where: {
        id: orderId,
      },
      data: {
        hiddenByCustomer: true,
      },
    });

    return res.status(200).json({
      message: "Order removed from your orders",
    });
  } catch (error) {
    console.error("Remove order error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  removeOrder,
};