import { notifyCartChanged } from "./cartService";

const API_URL = "http://localhost:5050/api";

// paymentMethod: "RAZORPAY" (pay online) or "COD" (cash on delivery)
export const createOrder = async (
  addressId,
  token,
  paymentMethod = "RAZORPAY"
) => {
  const response = await fetch(`${API_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      addressId,
      paymentMethod,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to create order"
    );
  }

  // The backend empties the cart when an order is placed
  notifyCartChanged();

  return data;
};

export const getOrders = async (token) => {
  const response = await fetch(`${API_URL}/orders`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch orders"
    );
  }

  return data;
};

export const getOrderById = async (orderId, token) => {
  const response = await fetch(
    `${API_URL}/orders/${orderId}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch order"
    );
  }

  return data;
};

// Cancel an order (allowed until it is shipped)
export const cancelOrder = async (orderId, token) => {
  const response = await fetch(
    `${API_URL}/orders/${orderId}/cancel`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to cancel order"
    );
  }

  return data;
};

// Remove a cancelled order from the customer's order list
export const removeOrder = async (orderId, token) => {
  const response = await fetch(
    `${API_URL}/orders/${orderId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to remove order"
    );
  }

  return data;
};
