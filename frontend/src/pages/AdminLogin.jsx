import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { postJson } from "../api.js";
import { inputClass } from "../adminShared.js";

const MESSAGES = {
  invalid_credentials: "Incorrect email or password.",
  too_many_attempts: "Too many failed attempts. Try again in 15 minutes.",
  required: "Enter your email and password.",
  forbidden: "Sign-in is not allowed from this address. Open the site from its normal address.",
  network: "Could not reach the server. Check your connection.",
  server: "Something went wrong on the server. Try again shortly.",
};

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await postJson("/api/admin/login", { email, password });
      navigate("/admin", { replace: true });
    } catch (err) {
      const code = err.errors?._form;
      setError(MESSAGES[code] || MESSAGES.server);
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-brand-navy">Admin sign in</h1>

        {error && (
          <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <label htmlFor="email" className="mt-4 block text-sm font-medium text-gray-800">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />

        <label htmlFor="password" className="mt-4 block text-sm font-medium text-gray-800">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-md bg-brand-sky px-4 py-2.5 font-semibold text-white hover:bg-brand-navy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}