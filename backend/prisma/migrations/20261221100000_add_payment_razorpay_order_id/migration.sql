-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "razorpayOrderId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Payment_razorpayOrderId_key" ON "Payment"("razorpayOrderId");

-- Emails are now stored lowercase (no existing collisions at time of writing)
UPDATE "User" SET "email" = LOWER(TRIM("email")) WHERE "email" <> LOWER(TRIM("email"));
