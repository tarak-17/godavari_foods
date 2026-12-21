const express = require("express");

const {
    createOrder,
    getOrders,
    getOrderById,
    cancelOrder,
    removeOrder,
  } = require("../controllers/order.controller");

const {
  authenticate,
} = require("../middleware/auth.middleware");

const {
  createOrderSchema,
} = require("../validators/order.validator");

const router = express.Router();

router.post(
  "/",
  authenticate,
  (req, res, next) => {
    const result = createOrderSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.issues,
      });
    }

    req.body = result.data;
    next();
  },
  createOrder
);

router.get(
    "/",
    authenticate,
    getOrders
  );

  router.get(
    "/:id",
    authenticate,
    getOrderById
  );

// Customer cancels their order (until shipped)
router.post(
  "/:id/cancel",
  authenticate,
  cancelOrder
);

// Customer removes a cancelled order from their list
router.delete(
  "/:id",
  authenticate,
  removeOrder
);

module.exports = router;