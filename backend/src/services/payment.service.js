const prisma = require("../config/prisma");

// =====================================
// RECORD A SUCCESSFUL RAZORPAY PAYMENT
//
// Used by:
//  - POST /payments/verify   (customer's browser, right after paying)
//  - POST /payments/webhook  (Razorpay's server, even if the browser
//                             was closed)
//  - the unpaid-order cleanup job
//
// Both may arrive for the same payment, so this is safe to call
// more than once.
//
// Returns { outcome, payment, order } where outcome is:
//   "CONFIRMED"        order was PENDING -> now CONFIRMED, payment PAID
//   "ALREADY_RECORDED" this payment was already recorded (no change)
//   "REFUND_PENDING"   order is no longer payable (e.g. cancelled):
//                      money must be refunded manually
// =====================================

const recordRazorpayPayment = async (paymentId, razorpayPaymentId) => {
  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: {
        id: paymentId,
      },
    });

    // Already recorded (e.g. webhook after verify)
    if (
      payment.transactionId === razorpayPaymentId &&
      ["PAID", "REFUND_PENDING", "REFUNDED"].includes(payment.status)
    ) {
      return { outcome: "ALREADY_RECORDED" };
    }

    // Confirm the order only if it is still waiting for payment
    const confirmed = await tx.order.updateMany({
      where: {
        id: payment.orderId,
        status: "PENDING",
      },
      data: {
        status: "CONFIRMED",
      },
    });

    if (confirmed.count === 1) {
      await tx.payment.update({
        where: {
          id: paymentId,
        },
        data: {
          status: "PAID",
          transactionId: razorpayPaymentId,
        },
      });

      return { outcome: "CONFIRMED" };
    }

    // Order is no longer payable but money was taken.
    // Only flag it if this payment wasn't already settled.
    const flagged = await tx.payment.updateMany({
      where: {
        id: paymentId,
        status: {
          in: ["PENDING", "CANCELLED"],
        },
      },
      data: {
        status: "REFUND_PENDING",
        transactionId: razorpayPaymentId,
      },
    });

    return {
      outcome: flagged.count === 1 ? "REFUND_PENDING" : "ALREADY_RECORDED",
    };
  });

  if (result.outcome === "REFUND_PENDING") {
    console.error(
      `Payment ${razorpayPaymentId} received for payment record ${paymentId} whose order is not PENDING - marked REFUND_PENDING`
    );
  }

  const payment = await prisma.payment.findUnique({
    where: {
      id: paymentId,
    },
    include: {
      order: true,
    },
  });

  const { order, ...paymentOnly } = payment;

  return {
    outcome: result.outcome,
    payment: paymentOnly,
    order,
  };
};

module.exports = {
  recordRazorpayPayment,
};
