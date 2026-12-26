import { useFestival } from "../festival/context";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiDollarSign,
  FiLoader,
  FiMapPin,
  FiPackage,
  FiShoppingBag,
  FiTrash2,
  FiXCircle,
} from "react-icons/fi";

import {
  cancelOrder,
  getOrderById,
  removeOrder,
} from "../services/orderService";
import RazorpayCheckout from "../components/RazorpayCheckout";
import { createPayment } from "../services/paymentService";
import Navbar from "../components/Navbar";

// Orders can be cancelled until they are shipped
const CANCELLABLE_STATUSES = ["PENDING", "CONFIRMED"];

const formatPrice = (price) => Number(price).toLocaleString("en-IN");

const formatDate = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getStatusStyle = (status) => {
  switch (status) {
    case "CONFIRMED":
    case "DELIVERED":
      return "border-green-200 bg-green-50 text-green-700";
    case "PENDING":
      return "border-yellow-200 bg-yellow-50 text-yellow-700";
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-700";
    case "SHIPPED":
      return "border-blue-200 bg-blue-50 text-blue-700";
    default:
      return "border-gray-200 bg-gray-50 text-gray-700";
  }
};

// Customer-friendly payment status
const getPaymentLabel = (payment) => {
  if (!payment) {
    return { text: "Awaiting payment", style: "bg-yellow-50 text-yellow-700" };
  }

  switch (payment.status) {
    case "PAID":
      return { text: "Paid", style: "bg-green-50 text-green-700" };
    case "REFUND_PENDING":
      return { text: "Refund in progress", style: "bg-blue-50 text-blue-700" };
    case "REFUNDED":
      return { text: "Refunded", style: "bg-green-50 text-green-700" };
    case "CANCELLED":
      return { text: "Cancelled", style: "bg-gray-100 text-gray-600" };
    default:
      return payment.method === "COD"
        ? { text: "Pay on delivery", style: "bg-yellow-50 text-yellow-700" }
        : { text: "Awaiting payment", style: "bg-yellow-50 text-yellow-700" };
  }
};

const getPrimaryImage = (product) => {
  const images = product?.images || [];
  return images.find((image) => image.isPrimary) || images[0];
};

const Orders = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const { celebrate } = useFestival();
  const [loading, setLoading] = useState(true);
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchOrder = async () => {
      if (!token) {
        setError("Please login to view this order.");
        setLoading(false);
        return;
      }

      try {
        setError("");

        const data = await getOrderById(id, token);

        setOrder(data.order);
      } catch (error) {
        console.error("Fetch order error:", error);

        setError(error.message || "Failed to fetch order.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id, token]);

  const handleCreatePayment = async () => {
    if (!order) return;

    try {
      setError("");
      setCreatingPayment(true);

      const data = await createPayment(order.id, token);

      setOrder((previousOrder) => ({
        ...previousOrder,
        payment: data.payment,
      }));
    } catch (error) {
      console.error("Create payment error:", error);

      setError(error.message || "Failed to create payment.");
    } finally {
      setCreatingPayment(false);
    }
  };

  const handlePaymentSuccess = (updatedOrder, verifiedPayment) => {
    if (verifiedPayment?.status === "PAID" && updatedOrder?.id === order.id) {
      celebrate(updatedOrder, false);
    }
    setOrder((previousOrder) => ({
      ...previousOrder,
      ...updatedOrder,
      payment: {
        ...previousOrder.payment,
        status: "PAID",
      },
    }));
  };

  // -----------------------------------
  // Cancel order
  // -----------------------------------
  const handleCancelOrder = async () => {
    const isPaid = order.payment?.status === "PAID";

    const confirmed = window.confirm(
      isPaid
        ? "Cancel this order? Your payment will be refunded."
        : "Cancel this order?"
    );

    if (!confirmed) return;

    try {
      setCancelling(true);
      setError("");
      setSuccess("");

      const data = await cancelOrder(order.id, token);

      setOrder((previousOrder) => ({
        ...previousOrder,
        status: data.order.status,
        payment: data.order.payment,
      }));

      setSuccess(data.message || "Order cancelled.");
    } catch (error) {
      console.error("Cancel order error:", error);
      setError(error.message || "Failed to cancel order.");
    } finally {
      setCancelling(false);
    }
  };

  // -----------------------------------
  // Remove cancelled order from list
  // -----------------------------------
  const handleRemoveOrder = async () => {
    const confirmed = window.confirm(
      "Remove this order from your orders?"
    );

    if (!confirmed) return;

    try {
      setRemoving(true);
      setError("");

      await removeOrder(order.id, token);

      navigate("/orders");
    } catch (error) {
      console.error("Remove order error:", error);
      setError(error.message || "Failed to remove order.");
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F5] px-4">
          <div className="flex flex-col items-center text-center">
            <FiLoader className="animate-spin text-4xl text-[#C9A227]" />

            <p className="mt-4 text-sm text-gray-600">
              Loading your order...
            </p>
          </div>
        </main>
      </>
    );
  }

  if (error && !order) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F5] px-4">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
              <FiAlertCircle className="text-2xl text-red-500" />
            </div>

            <h1 className="mt-5 text-xl font-bold text-gray-900">
              Unable to load order
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              {error}
            </p>

            <Link
              to="/orders"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#A88416]"
            >
              <FiArrowLeft />
              Back to Orders
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (!order) {
    return (
      <>
        <Navbar />

        <main className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F5] px-4">
          <div className="text-center">
            <FiPackage className="mx-auto text-5xl text-[#C9A227]" />

            <h1 className="mt-4 text-xl font-bold text-gray-900">
              Order not found
            </h1>

            <Link
              to="/orders"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#A88416] hover:underline"
            >
              <FiArrowLeft />
              Back to Orders
            </Link>
          </div>
        </main>
      </>
    );
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const isCashOnDelivery = order.payment?.method === "COD";
  const isPending = order.status === "PENDING";
  const isCancelled = order.status === "CANCELLED";
  const isPaid = order.payment?.status === "PAID";
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const paymentLabel = getPaymentLabel(order.payment);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FAF9F5] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {/* Back */}
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition-colors duration-200 hover:text-[#A88416]"
          >
            <FiArrowLeft />
            Back to Orders
          </Link>

          {/* Header */}
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#A88416]">
                Order Details
              </p>

              <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900">
                Order #{order.id}
              </h1>

              {order.createdAt && (
                <p className="mt-2 text-sm text-gray-500">
                  Placed on {formatDate(order.createdAt)}
                </p>
              )}
            </div>

            <span
              className={`inline-flex w-fit items-center rounded-full border px-4 py-2 text-sm font-semibold ${getStatusStyle(
                order.status
              )}`}
            >
              {order.status}
            </span>
          </div>

          {/* Status banners */}
          {order.status === "CONFIRMED" && isPaid && !isCashOnDelivery && (
            <div className="mt-6 flex items-start gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
              <FiCheckCircle className="mt-0.5 shrink-0 text-2xl text-green-600" />

              <div>
                <h2 className="font-semibold text-green-800">
                  Payment successful
                </h2>

                <p className="mt-1 text-sm leading-6 text-green-700">
                  Your payment has been received and your order has been
                  confirmed successfully.
                </p>
              </div>
            </div>
          )}

          {order.status === "CONFIRMED" && isCashOnDelivery && (
            <div className="mt-6 flex items-start gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
              <FiCheckCircle className="mt-0.5 shrink-0 text-2xl text-green-600" />

              <div>
                <h2 className="font-semibold text-green-800">
                  Order confirmed
                </h2>

                <p className="mt-1 text-sm leading-6 text-green-700">
                  Please keep ₹{formatPrice(order.totalAmount)} ready to pay
                  in cash when your order is delivered.
                </p>
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="mt-6 flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
              <FiXCircle className="mt-0.5 shrink-0 text-2xl text-red-600" />

              <div>
                <h2 className="font-semibold text-red-800">
                  Order cancelled
                </h2>

                <p className="mt-1 text-sm leading-6 text-red-700">
                  {order.payment?.status === "REFUND_PENDING"
                    ? "Your refund is being processed and should reach your account within 5-7 working days."
                    : order.payment?.status === "REFUNDED"
                    ? "Your payment has been refunded."
                    : "This order has been cancelled."}
                </p>
              </div>
            </div>
          )}

          {success && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
              <FiCheckCircle className="mt-0.5 shrink-0 text-green-600" />
              <p className="text-sm text-green-700">{success}</p>
            </div>
          )}

          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <FiAlertCircle className="mt-0.5 shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
            {/* Left */}
            <div className="space-y-6">
              {/* Items */}
              <section className="rounded-2xl border border-[#E8E3D5] bg-white shadow-sm">
                <div className="border-b border-[#E8E3D5] p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F7F2DF]">
                      <FiShoppingBag className="text-xl text-[#A88416]" />
                    </div>

                    <div>
                      <h2 className="font-bold text-gray-900">
                        Items in this order
                      </h2>

                      <p className="text-sm text-gray-500">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[#E8E3D5]">
                  {items.map((item) => {
                    const image = getPrimaryImage(item.product);
                    const lineTotal =
                      Number(item.unitPrice) * item.quantity;

                    return (
                      <div
                        key={item.id}
                        className="flex gap-4 p-5 sm:p-6"
                      >
                        <Link
                          to={`/products/${item.product.id}`}
                          className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F7F2DF] sm:h-24 sm:w-24"
                        >
                          {image?.url ? (
                            <img
                              src={image.url}
                              alt={image.altText || item.product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#C9A227]">
                              <FiPackage className="text-2xl" />
                            </div>
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/products/${item.product.id}`}
                            className="font-semibold text-gray-900 hover:text-[#A88416] hover:underline"
                          >
                            {item.product.name}
                          </Link>

                          {item.product.category?.name && (
                            <p className="mt-0.5 text-xs text-gray-500">
                              {item.product.category.name}
                            </p>
                          )}

                          <p className="mt-2 inline-flex rounded-full bg-[#F7F2DF] px-2.5 py-0.5 text-xs font-semibold text-[#A88416]">
                            {item.variant?.quantity}
                          </p>

                          <p className="mt-2 text-sm text-gray-600">
                            ₹{formatPrice(item.unitPrice)} × {item.quantity}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-xs text-gray-500">Subtotal</p>
                          <p className="mt-1 font-bold text-gray-900">
                            ₹{formatPrice(lineTotal)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-[#E8E3D5] p-5 sm:p-6">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-[#A88416]">
                    ₹{formatPrice(order.totalAmount)}
                  </span>
                </div>
              </section>

              {/* Delivery address */}
              {order.address && (
                <section className="rounded-2xl border border-[#E8E3D5] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F7F2DF]">
                      <FiMapPin className="text-xl text-[#A88416]" />
                    </div>

                    <h2 className="font-bold text-gray-900">
                      Delivery Address
                    </h2>
                  </div>

                  <div className="mt-4 space-y-1 text-sm leading-6 text-gray-600">
                    <p className="font-semibold text-gray-900">
                      {order.address.fullName}
                    </p>
                    <p>{order.address.phone}</p>
                    <p>{order.address.addressLine1}</p>
                    {order.address.addressLine2 && (
                      <p>{order.address.addressLine2}</p>
                    )}
                    <p>
                      {order.address.city}, {order.address.state}{" "}
                      {order.address.postalCode}
                    </p>
                  </div>
                </section>
              )}

              {/* Payment information */}
              <section className="rounded-2xl border border-[#E8E3D5] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F7F2DF]">
                    <FiCreditCard className="text-xl text-[#A88416]" />
                  </div>

                  <h2 className="font-bold text-gray-900">
                    Payment Information
                  </h2>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      Payment Method
                    </span>

                    <span className="font-medium text-gray-900">
                      {isCashOnDelivery ? "Cash on Delivery" : "Online Payment"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      Payment Status
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${paymentLabel.style}`}
                    >
                      {paymentLabel.text}
                    </span>
                  </div>
                </div>
              </section>
            </div>

            {/* Right */}
            <aside className="h-fit space-y-4 lg:sticky lg:top-24">
              <section className="rounded-2xl border border-[#E8E3D5] bg-white p-6 shadow-sm">
                <h2 className="text-xl font-bold text-gray-900">
                  Payment
                </h2>

                <div className="mt-5 flex items-center justify-between border-b border-[#E8E3D5] pb-5">
                  <span className="text-sm text-gray-500">
                    Order Total
                  </span>

                  <span className="text-xl font-bold text-[#A88416]">
                    ₹{formatPrice(order.totalAmount)}
                  </span>
                </div>

                {/* Online: start payment */}
                {isPending && !order.payment && (
                  <button
                    type="button"
                    onClick={handleCreatePayment}
                    disabled={creatingPayment}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-5 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#A88416] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {creatingPayment ? (
                      <>
                        <FiLoader className="animate-spin" />
                        Preparing Payment...
                      </>
                    ) : (
                      <>
                        <FiCreditCard />
                        Start Payment
                      </>
                    )}
                  </button>
                )}

                {/* Online: Razorpay */}
                {isPending &&
                  order.payment &&
                  !isCashOnDelivery &&
                  order.payment.status === "PENDING" && (
                    <div className="mt-5">
                      <RazorpayCheckout
                        orderId={order.id}
                        token={token}
                        onPaymentSuccess={handlePaymentSuccess}
                      />
                    </div>
                  )}

                {/* Cash on delivery */}
                {isCashOnDelivery && !isCancelled && !isPaid && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#FAF9F5] p-4">
                    <FiDollarSign className="mt-0.5 shrink-0 text-[#C9A227]" />
                    <p className="text-sm leading-6 text-gray-600">
                      Pay <strong>₹{formatPrice(order.totalAmount)}</strong> in
                      cash when your order is delivered.
                    </p>
                  </div>
                )}

                {/* Paid */}
                {isPaid && (
                  <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3.5 text-sm font-semibold text-green-700">
                    <FiCheckCircle />
                    Payment Completed
                  </div>
                )}

                {/* Waiting for online payment */}
                {isPending &&
                  !isCashOnDelivery &&
                  (!order.payment || order.payment.status === "PENDING") && (
                  <div className="mt-4 flex items-start gap-3">
                    <FiClock className="mt-0.5 shrink-0 text-[#C9A227]" />
                    <p className="text-xs leading-5 text-gray-500">
                      Complete the payment to confirm your order. Unpaid
                      online orders are cancelled automatically after 30
                      minutes.
                    </p>
                  </div>
                )}

                {!isCashOnDelivery && (
                  <div className="mt-6 border-t border-[#E8E3D5] pt-5">
                    <div className="flex items-start gap-3">
                      <FiCheckCircle className="mt-0.5 shrink-0 text-[#C9A227]" />

                      <p className="text-xs leading-5 text-gray-500">
                        Your payment is securely processed through Razorpay.
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Order actions */}
              {(canCancel || isCancelled) && (
                <section className="rounded-2xl border border-[#E8E3D5] bg-white p-6 shadow-sm">
                  {canCancel && (
                    <>
                      <button
                        type="button"
                        onClick={handleCancelOrder}
                        disabled={cancelling}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-600 transition-all duration-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {cancelling ? (
                          <FiLoader className="animate-spin" />
                        ) : (
                          <FiXCircle />
                        )}
                        Cancel Order
                      </button>

                      <p className="mt-3 text-center text-xs leading-5 text-gray-500">
                        You can cancel until your order is shipped.
                        {isPaid && " Your payment will be refunded."}
                      </p>
                    </>
                  )}

                  {isCancelled && (
                    <>
                      <button
                        type="button"
                        onClick={handleRemoveOrder}
                        disabled={removing}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E8E3D5] bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition-all duration-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {removing ? (
                          <FiLoader className="animate-spin" />
                        ) : (
                          <FiTrash2 />
                        )}
                        Remove from My Orders
                      </button>

                      <p className="mt-3 text-center text-xs leading-5 text-gray-500">
                        This hides the order from your list.
                      </p>
                    </>
                  )}
                </section>
              )}
            </aside>
          </div>
        </div>
      </main>
    </>
  );
};

export default Orders;
