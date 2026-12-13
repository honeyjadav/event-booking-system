import { useState } from "react";
import Field from "./Field";
import { parseApiError } from "../api/errors";
import { toLocalInput } from "../utils/format";

const EMPTY = { code: "", name: "", venue: "", category: "concert", date: "", price: "", seatsAvailable: "" };

export default function EventForm({ event, onSubmit }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(
    editing
      ? { code: event.code, name: event.name, venue: event.venue, category: event.category,
          date: toLocalInput(event.date), price: String(event.price), seatsAvailable: "" }
      : EMPTY
  );
  const [error, setError] = useState({ message: "", fieldErrors: {} });
  const [loading, setLoading] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const fe = error.fieldErrors;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError({ message: "", fieldErrors: {} });
    // Empty numbers become undefined, so the API reports them as missing instead of treating them as 0
    const payload = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      date: form.date ? new Date(form.date).toISOString() : undefined,
      price: form.price === "" ? undefined : Number(form.price),
    };
    if (!editing) payload.seatsAvailable = form.seatsAvailable === "" ? undefined : Number(form.seatsAvailable);
    try {
      await onSubmit(payload); // the parent closes the modal on success
    } catch (err) {
      setError(parseApiError(err));
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      {error.message && <p role="alert" className="form-error">{error.message}</p>}
      <Field label="Event code" name="code" value={form.code} onChange={update} error={fe.code} />
      <Field label="Name" name="name" value={form.name} onChange={update} error={fe.name} />
      <Field label="Venue" name="venue" value={form.venue} onChange={update} error={fe.venue} />
      <label className="block">
        <span className="form-label">Category</span>
        <select name="category" value={form.category} onChange={update}
                className="form-control">
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        {fe.category && <span className="mt-1 block text-sm text-red-600">{fe.category}</span>}
      </label>
      <Field label="Date and time" name="date" type="datetime-local" value={form.date} onChange={update} error={fe.date} />
      <Field label="Ticket price (₹)" name="price" type="number" min="0" value={form.price} onChange={update} error={fe.price} />
      {!editing && (
        <Field label="Seats available" name="seatsAvailable" type="number" min="0" value={form.seatsAvailable}
               onChange={update} error={fe.seatsAvailable} />
      )}
      <button disabled={loading} className="button-primary w-full">
        {loading ? "Saving..." : editing ? "Save changes" : "Create event"}
      </button>
    </form>
  );
}