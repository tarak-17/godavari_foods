const express = require("express");
const prisma = require("../config/prisma");
const {
  cancelOrderInTransaction,
} = require("../services/order.service");

const {
  authenticate,
  authorize,
} = require("../middleware/auth.middleware");

const router = express.Router();

// =====================================
// ADMIN AUTHENTICATION & AUTHORIZATION
// =====================================

router.use(authenticate);
router.use(authorize("ADMIN"));

// =====================================
// ADMIN DASHBOARD
// =====================================

router.get("/dashboard", async (req, res) => {
  try {
    const totalProducts = await prisma.product.count();

    const totalCustomers = await prisma.user.count({
      where: {
        role: "CUSTOMER",
      },
    });

    const totalOrders = await prisma.order.count();

    // Revenue = money actually received and kept:
    // paid online orders + delivered cash-on-delivery orders.
    // Cancelled, unpaid and refunded orders are not counted.
    const revenueResult = await prisma.payment.aggregate({
      where: {
        status: "PAID",
      },
      _sum: {
        amount: true,
      },
    });

    const totalRevenue = revenueResult._sum.amount || 0;

    // Cancelled orders that were paid and still need a manual refund
    const refundsDueResult = await prisma.payment.aggregate({
      where: {
        status: "REFUND_PENDING",
      },
      _count: true,
      _sum: {
        amount: true,
      },
    });

    const refundsDue = {
      count: refundsDueResult._count,
      amount: refundsDueResult._sum.amount || 0,
    };

    const recentOrders = await prisma.order.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalCustomers,
        totalOrders,
        totalRevenue,
        refundsDue,
        recentOrders,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load dashboard data.",
    });
  }
});

// =====================================
// ADMIN — ALL ORDERS
// =====================================

router.get("/orders", async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: {
        createdAt: "desc",
      },

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        address: true,

        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },

            variant: {
              select: {
                id: true,
                quantity: true,
                price: true,
              },
            },
          },
        },

        payment: true,
      },
    });

    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error("Admin orders error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load orders.",
    });
  }
});

// =====================================
// ADMIN — SINGLE ORDER
// =====================================

router.get("/orders/:id", async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },

      include: {
        // =====================================
        // CUSTOMER
        // =====================================

        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        // =====================================
        // DELIVERY ADDRESS
        // =====================================

        address: true,

        // =====================================
        // ORDER ITEMS
        // =====================================

        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },

            variant: {
              select: {
                id: true,
                quantity: true,
                price: true,
              },
            },
          },
        },

        // =====================================
        // PAYMENT
        // =====================================

        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error("Admin order details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load order details.",
    });
  }
});

// =====================================
// ADMIN — UPDATE ORDER STATUS
// =====================================

router.patch("/orders/:id/status", async (req, res) => {
    try {
      const orderId = Number(req.params.id);
      const { status } = req.body;
  
      // =====================================
      // VALIDATE ORDER ID
      // =====================================
  
      if (!Number.isInteger(orderId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID.",
        });
      }
  
      // =====================================
      // ALLOWED STATUSES
      // =====================================
  
      const allowedStatuses = [
        "PENDING",
        "CONFIRMED",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ];
  
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status.",
        });
      }
  
      // =====================================
      // FIND ORDER
      // =====================================
  
      const existingOrder = await prisma.order.findUnique({
        where: {
          id: orderId,
        },
      });
  
      if (!existingOrder) {
        return res.status(404).json({
          success: false,
          message: "Order not found.",
        });
      }
  
      const currentStatus = existingOrder.status;
  
      // =====================================
      // SAME STATUS
      // =====================================
  
      if (currentStatus === status) {
        return res.status(400).json({
          success: false,
          message: `Order is already ${status}.`,
        });
      }
  
      // =====================================
      // VALID STATUS TRANSITIONS
      // =====================================
  
      const validTransitions = {
        PENDING: ["CONFIRMED", "CANCELLED"],
  
        CONFIRMED: ["SHIPPED", "CANCELLED"],
  
        SHIPPED: ["DELIVERED"],
  
        DELIVERED: [],
  
        CANCELLED: [],
      };
  
      const allowedNextStatuses =
        validTransitions[currentStatus] || [];
  
      if (!allowedNextStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Order cannot be changed from ${currentStatus} to ${status}.`,
        });
      }
  
      // =====================================
      // UPDATE ORDER
      // =====================================
  
      // Update status and (when cancelling) return stock in one
      // transaction. The update only applies if the status is still
      // what we read above, so two admins (or an admin and a
      // payment) can't change the same order at the same time.
      const updatedOrder = await prisma.$transaction(async (tx) => {
        // Cancelling: shared logic (restock + payment -> refund/cancelled)
        if (status === "CANCELLED") {
          return cancelOrderInTransaction(tx, orderId, currentStatus);
        }

        const changed = await tx.order.updateMany({
          where: {
            id: orderId,
            status: currentStatus,
          },
          data: {
            status,
          },
        });

        if (changed.count === 0) {
          return null;
        }

        // Cash on delivery: money is collected on delivery
        if (status === "DELIVERED") {
          await tx.payment.updateMany({
            where: {
              orderId,
              method: "COD",
              status: "PENDING",
            },
            data: {
              status: "PAID",
            },
          });
        }

        return tx.order.findUnique({
          where: {
            id: orderId,
          },
          include: {
            payment: true,
          },
        });
      });

      if (!updatedOrder) {
        return res.status(409).json({
          success: false,
          message:
            "This order was just changed by someone else. Please refresh and try again.",
        });
      }
  
      // =====================================
      // RESPONSE MESSAGE
      // =====================================
  
      let message = "Order status updated successfully.";
  
      if (status === "CONFIRMED") {
        message = "Order confirmed successfully.";
      }
  
      if (status === "SHIPPED") {
        message = "Order shipped successfully.";
      }
  
      if (status === "DELIVERED") {
        message =
          updatedOrder.payment?.method === "COD"
            ? "Order delivered. Cash on delivery payment marked as paid."
            : "Order delivered successfully.";
      }
  
      if (status === "CANCELLED") {
        message =
          updatedOrder.payment?.status === "REFUND_PENDING"
            ? "Order cancelled and stock restored. This order was paid - refund the customer from the Razorpay dashboard, then click \"Mark as refunded\"."
            : "Order cancelled successfully. Stock has been restored.";
      }
  
      // =====================================
      // RESPONSE
      // =====================================
  
      return res.status(200).json({
        success: true,
        message,
        data: updatedOrder,
      });
    } catch (error) {
      console.error(
        "Admin order status update error:",
        error
      );
  
      return res.status(500).json({
        success: false,
        message: "Failed to update order status.",
      });
    }
  });

// =====================================
// ADMIN — CUSTOMERS
// Each customer with their order count and amount spent
// (money actually received: PAID payments only).
// =====================================

router.get("/customers", async (req, res) => {
  try {
    const customers = await prisma.user.findMany({
      where: {
        role: "CUSTOMER",
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        orders: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            payment: {
              select: {
                status: true,
                amount: true,
              },
            },
          },
        },
      },
    });

    const data = customers.map(({ orders, ...customer }) => {
      const totalSpent = orders.reduce(
        (total, order) =>
          order.payment?.status === "PAID"
            ? total + Number(order.payment.amount)
            : total,
        0
      );

      const lastOrderAt = orders.reduce(
        (latest, order) =>
          !latest || order.createdAt > latest ? order.createdAt : latest,
        null
      );

      return {
        ...customer,
        totalOrders: orders.length,
        activeOrders: orders.filter((order) =>
          ["PENDING", "CONFIRMED", "SHIPPED"].includes(order.status)
        ).length,
        totalSpent,
        lastOrderAt,
      };
    });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Admin customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load customers.",
    });
  }
});

// =====================================
// ADMIN — MARK PAYMENT AS REFUNDED
// Refunds are done manually in the Razorpay dashboard;
// this records that it was done.
// =====================================

router.patch("/orders/:id/refund", async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const updated = await prisma.payment.updateMany({
      where: {
        orderId,
        status: "REFUND_PENDING",
      },
      data: {
        status: "REFUNDED",
      },
    });

    if (updated.count === 0) {
      return res.status(400).json({
        success: false,
        message: "This order has no refund pending.",
      });
    }

    const payment = await prisma.payment.findUnique({
      where: {
        orderId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Payment marked as refunded.",
      data: payment,
    });
  } catch (error) {
    console.error("Admin mark refunded error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark payment as refunded.",
    });
  }
});

// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;