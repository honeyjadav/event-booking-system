export const formatDate = (iso) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
export const formatPrice = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
export const hasStarted = (iso) => new Date(iso) <= new Date();

// ISO string -> value for <input type="datetime-local"> in the user's time zone
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};