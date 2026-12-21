const API_URL = "http://localhost:5050/api";

// Tells the Navbar to refresh the cart count badge
export const notifyCartChanged = () => {
  window.dispatchEvent(new Event("cartChanged"));
};

export const getCart = async (token) => {
  const response = await fetch(`${API_URL}/cart`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch cart");
  }

  return data;
};

export const addToCart = async (
  productId,
  variantId,
  quantity,
  token
) => {
  const response = await fetch(`${API_URL}/cart`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      productId,
      variantId,
      quantity,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to add product to cart");
  }

  notifyCartChanged();

  return data;
};

export const updateCartItem = async (
  cartItemId,
  quantity,
  token
) => {
  const response = await fetch(
    `${API_URL}/cart/${cartItemId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        quantity,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update cart");
  }

  notifyCartChanged();

  return data;
};

export const removeCartItem = async (
  cartItemId,
  token
) => {
  const response = await fetch(
    `${API_URL}/cart/${cartItemId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to remove cart item");
  }

  notifyCartChanged();

  return data;
};

export const clearCart = async (token) => {
  const response = await fetch(`${API_URL}/cart`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to clear cart");
  }

  notifyCartChanged();

  return data;
};