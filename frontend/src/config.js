// Backend API address.
// Set VITE_API_URL in frontend/.env (e.g. https://api.godavarifoods.com/api)
// for a deployed site. Falls back to the local backend for development.
export const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5050/api"
).replace(/\/+$/, "");
