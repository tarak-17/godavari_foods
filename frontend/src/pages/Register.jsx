import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { loginUser, registerUser } from "../services/authService";

import {
  FiLoader,
  FiLock,
  FiMail,
  FiUser,
  FiUserPlus,
} from "react-icons/fi";

const inputClass =
  "w-full rounded-lg border border-[#DDD8C9] bg-white py-3 pl-11 pr-4 text-sm text-gray-900 outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/10 disabled:cursor-not-allowed disabled:bg-gray-50";

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const validate = () => {
    if (form.name.trim().length < 2) {
      return "Name must be at least 2 characters.";
    }

    if (form.password.length < 6) {
      return "Password must be at least 6 characters.";
    }

    if (form.password !== form.confirmPassword) {
      return "Passwords do not match.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);
      setError("");

      // 1. Create the account
      await registerUser(
        form.name.trim(),
        form.email.trim(),
        form.password
      );

      // 2. Log the new customer straight in
      const data = await loginUser(form.email.trim(), form.password);

      localStorage.setItem("token", data.token);

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      window.dispatchEvent(new Event("authChanged"));

      navigate("/");
    } catch (err) {
      console.error("Register error:", err);
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center px-4 py-10 sm:px-6">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E8E3D5] bg-white shadow-xl lg:grid-cols-2">
          {/* ================= LEFT SIDE ================= */}

          <div className="hidden bg-[#F7F2DF] p-12 lg:flex lg:flex-col lg:justify-between">
            <div>
              <Link to="/" className="inline-flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A227] bg-white">
                  <span className="font-bold text-[#C9A227]">G</span>
                </div>

                <div>
                  <p className="font-bold tracking-wide text-gray-900">
                    GODAVARI
                  </p>
                  <p className="text-[10px] font-medium tracking-[0.25em] text-[#A88416]">
                    FOODS
                  </p>
                </div>
              </Link>

              <div className="mt-20">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#A88416]">
                  Join Us
                </p>

                <h1 className="mt-4 text-4xl font-bold leading-tight text-gray-950">
                  Traditional foods, delivered home.
                </h1>

                <p className="mt-5 max-w-md leading-7 text-gray-600">
                  Create an account to order authentic Godavari foods,
                  save your addresses and track your orders.
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-500">
              Authentic taste. Traditional recipes.
            </p>
          </div>

          {/* ================= REGISTER FORM ================= */}

          <div className="p-6 sm:p-10 lg:p-12">
            <div className="mx-auto max-w-md">
              {/* Mobile Logo */}
              <div className="mb-10 lg:hidden">
                <Link to="/" className="inline-flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C9A227]">
                    <span className="font-bold text-[#C9A227]">G</span>
                  </div>

                  <div>
                    <p className="font-bold tracking-wide text-gray-900">
                      GODAVARI
                    </p>
                    <p className="text-[9px] font-medium tracking-[0.25em] text-[#A88416]">
                      FOODS
                    </p>
                  </div>
                </Link>
              </div>

              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#A88416]">
                  Account
                </p>

                <h2 className="mt-2 text-3xl font-bold text-gray-950">
                  Create your account
                </h2>

                <p className="mt-2 text-sm text-gray-600">
                  It only takes a minute.
                </p>
              </div>

              {error && (
                <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                {/* Name */}
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-medium text-gray-800"
                  >
                    Full Name
                  </label>

                  <div className="relative">
                    <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                    <input
                      id="name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter your name"
                      autoComplete="name"
                      required
                      disabled={loading}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-gray-800"
                  >
                    Email
                  </label>

                  <div className="relative">
                    <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Enter your email"
                      autoComplete="email"
                      required
                      disabled={loading}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-gray-800"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                    <input
                      id="password"
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="At least 6 characters"
                      autoComplete="new-password"
                      required
                      disabled={loading}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-medium text-gray-800"
                  >
                    Confirm Password
                  </label>

                  <div className="relative">
                    <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      required
                      disabled={loading}
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-5 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#A88416] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <FiLoader className="animate-spin text-lg" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      <FiUserPlus className="text-lg" />
                      Create Account
                    </>
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-gray-600">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-[#A88416] hover:underline"
                >
                  Login
                </Link>
              </p>

              <div className="mt-4 text-center">
                <Link
                  to="/"
                  className="text-sm font-medium text-gray-500 transition-colors duration-200 hover:text-[#A88416]"
                >
                  ← Back to home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
