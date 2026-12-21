const { z } = require("zod");

const createOrderSchema = z.object({
  addressId: z
    .number()
    .int("Address ID must be a whole number")
    .positive("Address ID must be greater than 0"),

  // RAZORPAY = pay online, COD = cash on delivery
  paymentMethod: z
    .enum(["RAZORPAY", "COD"], {
      message: "Payment method must be RAZORPAY or COD",
    })
    .default("RAZORPAY"),
});

module.exports = {
  createOrderSchema,
};