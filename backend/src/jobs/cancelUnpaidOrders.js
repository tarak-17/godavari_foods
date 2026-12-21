const prisma = require("../config/prisma");
const razorpay = require("../config/razorpay");
const { cancelOrderInTransaction } = require("../services/order.service");
const { recordRazorpayPayment } = require("../services/payment.service");

// =====================================
// AUTO-CANCEL UNPAID ONLINE ORDERS
//
// Stock is reserved when an order is placed. If an online order is
// never paid, cancel it after UNPAID_ORDER_TIMEOUT_MINUTES (default
// 30) so the stock goes back on sale.
//
// Safety: before cancelling, ask Razorpay whether the order was in
// fact paid (e.g. the customer paid but the browser and webhook both
// failed). If so, record the payment instead of cancelling.
// Cash-on-delivery orders are never touched (they are CONFIRMED).
// =====================================

// How often to look for unpaid orders (UNPAID_ORDER_CHECK_MINUTES,
// default 5). On a free database that sleeps when idle (e.g. Neon),
// use 15 so the database can rest between checks.
const checkEveryMinutes = () => {
  const value = Number(process.env.UNPAID_ORDER_CHECK_MINUTES);
  return Number.isFinite(value) && value > 0 ? value : 5;
};

const timeoutMinutes = () => {
  const value = Number(process.env.UNPAID_ORDER_TIMEOUT_MINUTES);
  return Number.isFinite(value) && value > 0 ? value : 30;
};

// Returns "PAID" (payment recorded), "WAIT" (payment in progress),
// "UNPAID", or "UNKNOWN" (Razorpay could not be reached)
const checkRazorpay = async (payment) => {
  if (!payment?.razorpayOrderId) {
    return "UNPAID";
  }

  try {
    const { items = [] } = await razorpay.orders.fetchPayments(
      payment.razorpayOrderId
    );

    const captured = items.find((item) => item.status === "captured");

    if (captured) {
      await recordRazorpayPayment(payment.id, captured.id);
      return "PAID";
    }

    // Authorized but not yet captured: money is held, don't cancel
    if (items.some((item) => item.status === "authorized")) {
      return "WAIT";
    }

    return "UNPAID";
  } catch (error) {
    console.error(
      `Unpaid-order check: could not reach Razorpay for ${payment.razorpayOrderId}:`,
      error?.error?.description || error.message
    );
    return "UNKNOWN";
  }
};

let running = false;

const cancelUnpaidOrders = async () => {
  // Don't start a new run while the previous one is still going
  if (running) {
    return { skipped: true };
  }

  running = true;

  const summary = { cancelled: [], paid: [], kept: [] };

  try {
    const cutoff = new Date(Date.now() - timeoutMinutes() * 60 * 1000);

    const orders = await prisma.order.findMany({
      where: {
        status: "PENDING",
        createdAt: {
          lt: cutoff,
        },
        // Online orders only (no payment yet, or a Razorpay payment)
        OR: [
          { payment: null },
          { payment: { method: "RAZORPAY" } },
        ],
      },
      include: {
        payment: true,
      },
    });

    for (const order of orders) {
      const paymentStatus = order.payment?.status;

      // Payment already recorded as paid but the order was left
      // pending (older orders): confirm it, never cancel it
      if (paymentStatus === "PAID") {
        const confirmed = await prisma.order.updateMany({
          where: { id: order.id, status: "PENDING" },
          data: { status: "CONFIRMED" },
        });

        if (confirmed.count) {
          summary.paid.push(order.id);
        }
        continue;
      }

      // Only cancel when no money has been recorded
      if (paymentStatus && paymentStatus !== "PENDING") {
        summary.kept.push(order.id);
        continue;
      }

      const razorpayStatus = await checkRazorpay(order.payment);

      if (razorpayStatus === "PAID") {
        summary.paid.push(order.id);
        continue;
      }

      if (razorpayStatus !== "UNPAID") {
        summary.kept.push(order.id);
        continue;
      }

      const cancelled = await prisma.$transaction((tx) =>
        cancelOrderInTransaction(tx, order.id, "PENDING")
      );

      if (cancelled) {
        summary.cancelled.push(order.id);
      }
    }

    if (summary.cancelled.length || summary.paid.length) {
      console.log(
        `Unpaid-order check: cancelled [${summary.cancelled.join(", ")}], found paid [${summary.paid.join(", ")}]`
      );
    }
  } catch (error) {
    console.error("Unpaid-order check failed:", error);
  } finally {
    running = false;
  }

  return summary;
};

const startUnpaidOrderJob = () => {
  // First run shortly after start-up, then every 5 minutes
  setTimeout(cancelUnpaidOrders, 10 * 1000);
  setInterval(cancelUnpaidOrders, checkEveryMinutes() * 60 * 1000);

  console.log(
    `⏱  Unpaid online orders will be cancelled after ${timeoutMinutes()} minutes (checked every ${checkEveryMinutes()} min)`
  );
};

module.exports = {
  cancelUnpaidOrders,
  startUnpaidOrderJob,
};
