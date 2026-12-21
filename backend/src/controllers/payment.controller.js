const crypto = require("crypto");
const prisma = require("../config/prisma");
const razorpay = require("../config/razorpay");
const {
  recordRazorpayPayment,
} = require("../services/payment.service");

// Create a payment record for an order
const createPayment = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { orderId } = req.body;

    // Find the order belonging to the logged-in user
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    // Prevent duplicate payments
    if (order.payment) {
      return res.status(400).json({
        message: "Payment already exists for this order",
      });
    }

    if (order.status !== "PENDING") {
      return res.status(400).json({
        message: `This order is ${order.status.toLowerCase()} and cannot be paid`,
      });
    }

    // Create a pending payment
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        amount: order.totalAmount,
        method: "RAZORPAY",
        status: "PENDING",
      },
    });

    return res.status(201).json({
      message: "Payment created successfully",
      payment,
    });
  } catch (error) {
    console.error("Create payment error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// Get payment for a specific order
const getPaymentByOrderId = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (!order.payment) {
      return res.status(404).json({
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      message: "Payment fetched successfully",
      payment: order.payment,
    });
  } catch (error) {
    console.error("Get payment error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// Create a Razorpay order
const createRazorpayOrder = async (req, res) => {
  try {
    const userId = req.user.userId;
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    // Find the user's order
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    // Payment record must already exist
    if (!order.payment) {
      return res.status(400).json({
        message: "Payment has not been created for this order",
      });
    }

    if (order.payment.method !== "RAZORPAY") {
      return res.status(400).json({
        message: "This order is cash on delivery",
      });
    }

    // Only pending payments can be processed
    if (order.payment.status !== "PENDING") {
      return res.status(400).json({
        message: "Payment is not pending",
      });
    }

    // Only orders still waiting for payment can be paid
    if (order.status !== "PENDING") {
      return res.status(400).json({
        message: `This order is ${order.status.toLowerCase()} and cannot be paid`,
      });
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(Number(order.totalAmount) * 100),
      currency: "INR",
      receipt: `order_${order.id}`,
    });

    // Remember which Razorpay order belongs to this payment.
    // verifyPayment only accepts payments made against this ID.
    await prisma.payment.update({
      where: {
        id: order.payment.id,
      },
      data: {
        razorpayOrderId: razorpayOrder.id,
      },
    });

    return res.status(201).json({
      message: "Razorpay order created successfully",
      razorpayOrder,
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);

    return res.status(500).json({
      message: "Something went wrong",
      error: error.message,
    });
  }
};



const verifyPayment = async (req, res) => {
  try {
    const userId = req.user.userId;

    const {
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = req.body;

    // Find the user's order
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    // Make sure payment exists
    if (!order.payment) {
      return res.status(400).json({
        message: "Payment not found for this order",
      });
    }

    if (order.payment.method !== "RAZORPAY") {
      return res.status(400).json({
        message: "This order is cash on delivery",
      });
    }

    // Prevent verifying an already completed payment.
    // (CANCELLED is allowed through: the customer may have paid just
    // as the order was cancelled; that is recorded as a refund below.)
    // (The same payment ID is let through: the Razorpay webhook may
    // have recorded it a moment before this request arrived.)
    if (
      !["PENDING", "CANCELLED"].includes(order.payment.status) &&
      order.payment.transactionId !== razorpayPaymentId
    ) {
      return res.status(400).json({
        message: "Payment is already completed",
      });
    }

    // The payment must be for the Razorpay order we created for
    // THIS order (otherwise a cheap order's payment could be used
    // to mark an expensive order as paid)
    if (
      !order.payment.razorpayOrderId ||
      order.payment.razorpayOrderId !== razorpayOrderId
    ) {
      return res.status(400).json({
        message: "Payment does not match this order",
      });
    }

    // Create the signature that Razorpay expects
    const generatedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_KEY_SECRET
      )
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    // Compare Razorpay's signature with our generated signature
    // (constant-time comparison)
    const expected = Buffer.from(generatedSignature);
    const received = Buffer.from(razorpaySignature);

    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.status(400).json({
        message: "Payment verification failed",
      });
    }

    // Record the payment (shared with the Razorpay webhook)
    const result = await recordRazorpayPayment(
      order.payment.id,
      razorpayPaymentId
    );

    if (result.payment.status !== "PAID") {
      // REFUND_PENDING: order was cancelled before payment arrived
      return res.status(409).json({
        message:
          "This order can no longer be paid. If money was deducted, it will be refunded - please contact support.",
      });
    }

    // CONFIRMED, or ALREADY_RECORDED by the webhook a moment earlier
    const payment = result.payment;
    const updatedOrder = result.order;

    return res.status(200).json({
      message: "Payment verified successfully",
      payment,
      order: updatedOrder,
    });
  } catch (error) {
    // Same Razorpay payment ID used twice
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This payment has already been used",
      });
    }

    console.error("Verify payment error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// =====================================
// RAZORPAY WEBHOOK
// Razorpay calls this directly when a payment succeeds, so the
// order is confirmed even if the customer closed the browser
// before the site could verify the payment.
//
// Setup (Razorpay Dashboard -> Settings -> Webhooks):
//   URL:    https://<your-backend>/api/payments/webhook
//   Secret: same value as RAZORPAY_WEBHOOK_SECRET in .env
//   Events: payment.captured, order.paid
// =====================================

const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      console.error("RAZORPAY_WEBHOOK_SECRET is not set - webhook rejected");

      return res.status(500).json({
        message: "Webhook not configured",
      });
    }

    // 1. Check the request really comes from Razorpay
    const received = Buffer.from(
      String(req.headers["x-razorpay-signature"] || "")
    );

    const expected = Buffer.from(
      crypto
        .createHmac("sha256", secret)
        .update(req.rawBody || "")
        .digest("hex")
    );

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(400).json({
        message: "Invalid signature",
      });
    }

    const event = req.body?.event;

    // Only successful payments matter here; acknowledge the rest
    if (!["payment.captured", "order.paid"].includes(event)) {
      return res.status(200).json({ status: "ignored" });
    }

    const entity = req.body?.payload?.payment?.entity;

    if (!entity?.id || !entity?.order_id) {
      return res.status(200).json({ status: "ignored" });
    }

    // 2. Find our payment by the Razorpay order it was made against
    const payment = await prisma.payment.findUnique({
      where: {
        razorpayOrderId: entity.order_id,
      },
    });

    if (!payment) {
      console.error(
        `Webhook: no payment found for Razorpay order ${entity.order_id}`
      );

      return res.status(200).json({ status: "unknown order" });
    }

    // 3. Amount must match what we asked for
    const expectedAmount = Math.round(Number(payment.amount) * 100);

    if (Number(entity.amount) !== expectedAmount) {
      console.error(
        `Webhook: amount mismatch for payment ${entity.id} (got ${entity.amount}, expected ${expectedAmount})`
      );

      return res.status(200).json({ status: "amount mismatch" });
    }

    // 4. Record it (safe if /verify already did)
    const result = await recordRazorpayPayment(payment.id, entity.id);

    return res.status(200).json({
      status: result.outcome,
    });
  } catch (error) {
    console.error("Razorpay webhook error:", error);

    // Non-2xx makes Razorpay retry later
    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

module.exports = {
    createPayment,
    getPaymentByOrderId,
    createRazorpayOrder,
    verifyPayment,
    razorpayWebhook,
  };