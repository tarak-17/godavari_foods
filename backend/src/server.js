const express = require("express");

const cors = require("cors");

const multer = require("multer");

require("dotenv").config();

const prisma = require("./config/prisma");

const { startUnpaidOrderJob } = require("./jobs/cancelUnpaidOrders");

const authRoutes = require("./routes/auth.routes");

const categoryRoutes = require("./routes/category.routes");

const productRoutes = require("./routes/product.routes");

const cartRoutes = require("./routes/cart.routes");

const orderRoutes = require("./routes/order.routes");

const addressRoutes = require("./routes/address.routes");

const paymentRoutes = require("./routes/payment.routes");

const uploadRoutes = require("./routes/upload.routes");

// =====================================
// ADMIN ROUTES
// =====================================

const adminRoutes = require("./routes/admin.routes");

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

// In production set CORS_ORIGIN to the store's address(es), comma
// separated, e.g. https://godavari-foods.vercel.app
// When it is not set (local development) every origin is allowed.
// Tolerates common copy-paste mistakes: quotes, spaces, a trailing "/"
// or a page path (https://site.com/login -> https://site.com).
const normalizeOrigin = (value) => {
  const cleaned = value.trim().replace(/^["']+|["']+$/g, "").trim();

  if (!cleaned) {
    return null;
  }

  try {
    return new URL(cleaned).origin.toLowerCase();
  } catch {
    return cleaned.replace(/\/+$/, "").toLowerCase();
  }
};

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

console.log(
  allowedOrigins.length
    ? `🌐 CORS allowed origins: ${allowedOrigins.join(", ")}`
    : "🌐 CORS: CORS_ORIGIN not set, every origin allowed"
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Same-origin requests, curl, Razorpay webhooks: no Origin header
      if (!origin || !allowedOrigins.length) {
        return callback(null, true);
      }

      const allowed = allowedOrigins.includes(origin.toLowerCase());

      if (!allowed) {
        console.warn(
          `CORS blocked request from ${origin}. Add it to CORS_ORIGIN to allow it.`
        );
      }

      return callback(null, allowed);
    },
  })
);

app.use(
  express.json({
    // Keep the exact request bytes: the Razorpay webhook signature
    // is calculated over the raw body.
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);

// =====================================
// ROUTES
// =====================================

app.use("/api/auth", authRoutes);

app.use("/api/categories", categoryRoutes);

app.use("/api/products", productRoutes);

app.use("/api/cart", cartRoutes);

app.use("/api/orders", orderRoutes);

app.use("/api/addresses", addressRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/uploads", uploadRoutes);

// =====================================
// ADMIN ROUTES
// =====================================

app.use("/api/admin", adminRoutes);

// =====================================
// HOME ROUTE
// =====================================

// Used by the host's health check and the uptime pinger that keeps
// the free server awake. Does not touch the database.
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Godavari Foods API",
  });
});

// =====================================
// 404 + ERROR HANDLERS
// =====================================

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Multer errors (e.g. file too large)
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : err.message,
    });
  }

  // Invalid JSON body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON in request body",
    });
  }

  // Errors thrown by the upload file filter
  if (err.message && err.message.startsWith("Only JPG")) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  console.error("Unhandled error:", err);

  return res.status(500).json({
    message: "Something went wrong",
  });
});

// =====================================
// SERVER
// =====================================

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();

    console.log(
      "✅ Database connected successfully"
    );

    app.listen(PORT, () => {
      console.log(
        `🚀 Server running on http://localhost:${PORT}`
      );
    });

    startUnpaidOrderJob();

  } catch (error) {

    console.error(
      "❌ Database connection failed:",
      error
    );

    process.exit(1);
  }
}

startServer();