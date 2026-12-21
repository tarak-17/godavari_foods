import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiRefreshCw,
  FiSearch,
  FiUsers,
} from "react-icons/fi";

const API_URL = "http://localhost:5050/api";

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const AdminCustomers = () => {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/admin/customers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to load customers.");
      }

      setCustomers(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      console.error("Admin customers error:", err);
      setError(err.message || "Failed to load customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const query = search.trim().toLowerCase();

  const visibleCustomers = query
    ? customers.filter(
        (customer) =>
          customer.name?.toLowerCase().includes(query) ||
          customer.email?.toLowerCase().includes(query)
      )
    : customers;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-950">Customers</h1>

          <p className="mt-1 text-sm text-gray-500">
            Registered customers and their orders.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCustomers}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E8E3D5] bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-[#C9A227] hover:text-[#A88416] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiRefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Count + search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 rounded-xl border border-[#E8E3D5] bg-white px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F7F2DF] text-[#A88416]">
            <FiUsers size={19} />
          </div>

          <div>
            <p className="text-xs text-gray-400">Total Customers</p>
            <p className="text-lg font-bold text-gray-950">
              {loading ? "..." : customers.length}
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or email"
            className="w-full rounded-lg border border-[#E8E3D5] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#C9A227]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E8E3D5] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b border-[#E8E3D5]">
                {["Customer", "Joined", "Orders", "Spent", "Last Order"].map(
                  (heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-gray-400"
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center text-sm text-gray-400">
                    Loading customers...
                  </td>
                </tr>
              ) : visibleCustomers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center text-sm text-gray-500">
                    {query ? "No customers match your search." : "No customers yet."}
                  </td>
                </tr>
              ) : (
                visibleCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-[#E8E3D5] last:border-b-0 hover:bg-[#FDFBF4]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F2DF] text-sm font-semibold text-[#A88416]">
                          {customer.name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900">
                            {customer.name}
                          </p>
                          <p className="truncate text-xs text-gray-400">
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {formatDate(customer.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-900">
                      <span className="font-semibold">{customer.totalOrders}</span>
                      {customer.activeOrders > 0 && (
                        <span className="ml-2 rounded-full bg-[#F7F2DF] px-2 py-0.5 text-[11px] font-semibold text-[#A88416]">
                          {customer.activeOrders} active
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                      {formatPrice(customer.totalSpent)}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {formatDate(customer.lastOrderAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCustomers;
