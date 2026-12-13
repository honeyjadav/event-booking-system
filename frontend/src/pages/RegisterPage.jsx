import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { parseApiError } from "../api/errors";
import AuthCard from "../components/AuthCard";
import Field from "../components/Field";

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState({ message: "", fieldErrors: {} });
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError({ message: "", fieldErrors: {} });
    try {
      await register(form); // registering also logs you in
      navigate("/", { replace: true });
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Create your account" subtitle="Join to discover and book events">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error.message && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error.message}
          </p>
        )}
        <Field label="Name" name="name" autoComplete="name" value={form.name}
               onChange={update} error={error.fieldErrors.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email}
               onChange={update} error={error.fieldErrors.email} />
        <Field label="Password (8+ characters)" name="password" type="password" autoComplete="new-password"
               value={form.password} onChange={update} error={error.fieldErrors.password} />
        <button disabled={loading}
                className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60">
          {loading ? "Creating account..." : "Sign up"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already registered? <Link to="/login" className="font-medium text-indigo-600">Log in</Link>
      </p>
    </AuthCard>
  );
}