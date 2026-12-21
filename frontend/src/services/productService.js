const API_URL = "http://localhost:5050/api";

// Loads ALL products. The API returns products in pages
// (max 100 per page), so keep fetching until the last page.
export const getProducts = async () => {
  const PAGE_SIZE = 100;
  const products = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await fetch(
      `${API_URL}/products?page=${page}&limit=${PAGE_SIZE}`
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch products");
    }

    products.push(...(data.products || []));
    totalPages = data.pagination?.totalPages || 1;
    page += 1;
  } while (page <= totalPages);

  return {
    products,
  };
};