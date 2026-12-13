const input =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500";

export default function EventFilters({ values, onChange, onSubmit, onReset }) {
  const set = (e) => onChange({ ...values, [e.target.name]: e.target.value });

  return (
    <form
      onSubmit={onSubmit}
      className="mb-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4"
    >
      <input name="name" value={values.name} onChange={set} placeholder="Event name" className={input} />
      <input name="venue" value={values.venue} onChange={set} placeholder="Venue" className={input} />
      <select name="category" value={values.category} onChange={set} aria-label="Category" className={input}>
        <option value="">All categories</option>
        <option value="concert">Concert</option>
        <option value="conference">Conference</option>
        <option value="sports">Sports</option>
        <option value="theatre">Theatre</option>
      </select>
      <div className="flex gap-2">
        <input type="number" min="0" name="minPrice" value={values.minPrice} onChange={set} placeholder="Min ₹" className={input} />
        <input type="number" min="0" name="maxPrice" value={values.maxPrice} onChange={set} placeholder="Max ₹" className={input} />
      </div>
      <input type="date" name="from" value={values.from} onChange={set} aria-label="From date" className={input} />
      <input type="date" name="to" value={values.to} onChange={set} aria-label="To date" className={input} />
      <div className="flex gap-2 sm:col-span-2">
        <button className="flex-1 rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Search
        </button>
        <button type="button" onClick={onReset} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
          Reset
        </button>
      </div>
    </form>
  );
}