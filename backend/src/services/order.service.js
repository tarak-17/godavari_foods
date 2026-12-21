// =====================================
// SHARED ORDER LOGIC
// Used by both the customer and admin order routes so that
// cancelling always behaves the same way.
// =====================================

// Orders can be cancelled until they have been shipped
const CANCELLABLE_STATUSES = ["PENDING", "CONFIRMED"];

// -------------------------------------
// Cancel an order inside a transaction.
//
// - Only cancels if the order's status is still `fromStatus`
//   (protects against two changes at the same time).
// - Puts the ordered quantities back into stock.
// - Payment:
//     PAID    -> REFUND_PENDING (admin refunds manually in Razorpay)
//     PENDING -> CANCELLED (nothing was paid, incl. cash on delivery)
//
// Returns the updated order (with payment), or null if the order
// was changed by someone else first.
// -------------------------------------
const cancelOrderInTransaction = async (tx, orderId, fromStatus) => {
  const changed = await tx.order.updateMany({
    where: {
      id: orderId,
      status: fromStatus,
    },
    data: {
      status: "CANCELLED",
    },
  });

  if (changed.count === 0) {
    return null;
  }

  // Return stock
  const items = await tx.orderItem.findMany({
    where: {
      orderId,
    },
  });

  for (const item of items) {
    await tx.productVariant.update({
      where: {
        id: item.variantId,
      },
      data: {
        stock: {
          increment: item.quantity,
        },
      },
    });
  }

  // Update payment
  const payment = await tx.payment.findUnique({
    where: {
      orderId,
    },
  });

  if (payment?.status === "PAID") {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "REFUND_PENDING" },
    });
  } else if (payment?.status === "PENDING") {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "CANCELLED" },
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
};

module.exports = {
  CANCELLABLE_STATUSES,
  cancelOrderInTransaction,
};
