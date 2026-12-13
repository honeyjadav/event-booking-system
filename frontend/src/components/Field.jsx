export default function Field({ label, error, ...inputProps }) {
  return (
    <label className="block">
      <span className="form-label">{label}</span>
      <input
        {...inputProps}
        aria-invalid={Boolean(error)}
        className={`form-control ${error ? "border-red-400" : ""}`}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}