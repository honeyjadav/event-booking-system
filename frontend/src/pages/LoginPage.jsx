import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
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
          <p role="alert" className="form-error">
            {error.message}
          </p>
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email}
               onChange={update} error={error.fieldErrors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password"
               value={form.password} onChange={update} error={error.fieldErrors.password} />
        <button disabled={loading} className="button-primary auth-submit">
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthCard>
  );
}