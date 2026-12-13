import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { parseApiError } from "../api/errors";
import AuthCard from "../components/AuthCard.jsx";
import Field from "../components/Field";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState({ message: "", fieldErrors: {} });
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError({ message: "", fieldErrors: {} });
    try {
      await login(form);
      navigate(location.state?.from || "/", { replace: true }); // go back to where they were headed
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Welcome back" subtitle="Log in to book your next event">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error.message && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error.message}
          </p>
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email}
               onChange={update} error={error.fieldErrors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password"
               value={form.password} onChange={update} error={error.fieldErrors.password} />
        <button disabled={loading}
                className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60">
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        New here? <Link to="/register" className="font-medium text-indigo-600">Create an account</Link>
      </p>
    </AuthCard>
  );
}