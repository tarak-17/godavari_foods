import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiEdit,
  FiPackage,
  FiStar,
  FiTrash2,
} from "react-icons/fi";

const API_URL = "http://localhost:5050/api";

const formatPrice = (value) =>
  `₹${Number(value || 0).toFixed(2)}`;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";

const stockClass = (stock) =>
  stock === 0
    ? "text-red-600"
    : stock <= 10
    ? "text-orange-600"
    : "text-green-600";

const AdminProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState(null);

  // -----------------------------------------
  // Fetch product
  // -----------------------------------------
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/products/${id}`);
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data?.message || "Failed to load product."
          );
        }

        setProduct(data?.product || null);
      } catch (err) {
        setError(err.message || "Failed to load product.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleUnauthorized = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/admin/login");
  };

  // -----------------------------------------
  // Delete product
  // -----------------------------------------
  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      handleUnauthorized();
      return;
    }

    try {
      setDeleting(true);
      setError("");

      const response = await fetch(
        `${API_URL}/products/${product.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data?.message || "Failed to delete product."
        );
      }

      navigate("/admin/products");
    } catch (err) {
      setError(err.message || "Failed to delete product.");
    } finally {
      setDeleting(false);
    }
  };

  // -----------------------------------------
  // Loading / error states
  // -----------------------------------------
  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E8E3D5] bg-white p-10 text-center">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[#E8E3D5] border-t-[#C9A227]" />

        <p className="text-sm text-gray-500">
          Loading product...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rounded-2xl border border-[#E8E3D5] bg-white p-10 text-center">
        <FiPackage
          size={42}
          className="mx-auto text-[#C9A227]"
        />

        <p className="mt-4 text-sm text-red-600">
          {error || "Product not found."}
        </p>

        <Link
          to="/admin/products"
          className="mt-6 inline-flex rounded-xl border border-[#E8E3D5] px-5 py-2.5 text-sm font-medium transition hover:border-[#C9A227] hover:bg-[#F7F2DF]"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  const images = Array.isArray(product.images)
    ? product.images
    : [];

  const primaryImage =
    images.find((image) => image.isPrimary) || images[0];

  const selectedImage =
    images.find((image) => image.id === selectedImageId) ||
    primaryImage;

  const variants = Array.isArray(product.variants)
    ? [...product.variants].sort((a, b) => a.id - b.id)
    : [];

  const totalVariantStock = variants.reduce(
    (total, variant) => total + Number(variant.stock || 0),
    0
  );

  const reviews = Array.isArray(product.reviews)
    ? product.reviews
    : [];

  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (total, review) => total + Number(review.rating || 0),
          0
        ) / reviews.length
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/products"
            title="Back to products"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E3D5] bg-white text-[#171717] transition hover:border-[#C9A227] hover:text-[#A88416]"
          >
            <FiArrowLeft size={18} />
          </Link>

          <div>
            <p className="text-xs text-gray-500">
              Product #{product.id}
            </p>

            <h1 className="text-2xl font-semibold text-[#171717]">
              {product.name}
            </h1>
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            to={`/admin/products/${product.id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C9A227] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A88416]"
          >
            <FiEdit size={16} />
            Edit
          </Link>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-200 border-t-red-500" />
            ) : (
              <FiTrash2 size={16} />
            )}
            Delete
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Images */}
        <section className="rounded-2xl border border-[#E8E3D5] bg-white p-4">
          {selectedImage?.url ? (
            <img
              src={selectedImage.url}
              alt={selectedImage.altText || product.name}
              className="h-80 w-full rounded-xl bg-[#FAF9F5] object-contain"
            />
          ) : (
            <div className="flex h-80 items-center justify-center rounded-xl bg-[#F7F2DF] text-[#C9A227]">
              <FiPackage size={48} />
            </div>
          )}

          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((image) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImageId(image.id)}
                  className={`overflow-hidden rounded-lg border-2 transition ${
                    image.id === selectedImage?.id
                      ? "border-[#C9A227]"
                      : "border-transparent"
                  }`}
                >
                  <img
                    src={image.url}
                    alt={image.altText || product.name}
                    className="h-16 w-16 object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {selectedImage?.altText && (
            <p className="mt-3 text-xs text-gray-500">
              Alt text: {selectedImage.altText}
            </p>
          )}
        </section>

        {/* Details */}
        <section className="rounded-2xl border border-[#E8E3D5] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#171717]">
            Details
          </h2>

          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-gray-500">Slug</dt>
              <dd className="mt-1 break-all text-sm font-medium">
                {product.slug}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-gray-500">Category</dt>
              <dd className="mt-1 text-sm font-medium">
                {product.category?.name || "Uncategorized"}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-gray-500">Base price</dt>
              <dd className="mt-1 text-sm font-medium">
                {formatPrice(product.price)}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-gray-500">Base stock</dt>
              <dd
                className={`mt-1 text-sm font-semibold ${stockClass(
                  Number(product.stock)
                )}`}
              >
                {product.stock}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-gray-500">Reviews</dt>
              <dd className="mt-1 flex items-center gap-1 text-sm font-medium">
                {averageRating !== null ? (
                  <>
                    <FiStar
                      size={14}
                      className="fill-[#C9A227] text-[#C9A227]"
                    />
                    {averageRating.toFixed(1)} ({reviews.length})
                  </>
                ) : (
                  "No reviews yet"
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-gray-500">Last updated</dt>
              <dd className="mt-1 text-sm font-medium">
                {formatDate(product.updatedAt)}
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs text-gray-500">Description</dt>
              <dd className="mt-1 whitespace-pre-line text-sm text-gray-700">
                {product.description || "No description."}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Variants */}
      <section className="overflow-hidden rounded-2xl border border-[#E8E3D5] bg-white">
        <div className="flex items-center justify-between border-b border-[#E8E3D5] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#171717]">
            Variants
          </h2>

          <span className="text-sm text-gray-500">
            Total stock:{" "}
            <span
              className={`font-semibold ${stockClass(
                totalVariantStock
              )}`}
            >
              {totalVariantStock}
            </span>
          </span>
        </div>

        {variants.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-gray-500">
            No variants.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-[#FAF9F5]">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Stock
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8E3D5]">
                {variants.map((variant) => (
                  <tr key={variant.id}>
                    <td className="px-6 py-3 text-sm font-medium">
                      {variant.quantity}
                    </td>
                    <td className="px-6 py-3 text-sm">
                      {formatPrice(variant.price)}
                    </td>
                    <td
                      className={`px-6 py-3 text-sm font-semibold ${stockClass(
                        Number(variant.stock)
                      )}`}
                    >
                      {variant.stock}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminProductDetails;
