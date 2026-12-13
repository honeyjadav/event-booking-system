export default function EventFilters({ values, onChange, onSubmit, onReset }) {
  const set = (e) => onChange({ ...values, [e.target.name]: e.target.value });

  return (
    <form onSubmit={onSubmit} className="filter-panel">
      <div className="filter-topline">
        <h2 className="filter-title">Find your kind of event</h2>
        <span className="filter-hint">Narrow it down to your next great day</span>
      </div>
      <div className="filter-grid">
        <input name="name" value={values.name} onChange={set} placeholder="Event name" className="filter-control" aria-label="Event name" />
        <input name="venue" value={values.venue} onChange={set} placeholder="Venue" className="filter-control" aria-label="Venue" />
        <select name="category" value={values.category} onChange={set} aria-label="Category" className="filter-control">
          <option value="">All categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <div className="flex gap-2">
          <input type="number" min="0" name="minPrice" value={values.minPrice} onChange={set} placeholder="Min ₹" className="filter-control" aria-label="Minimum price" />
          <input type="number" min="0" name="maxPrice" value={values.maxPrice} onChange={set} placeholder="Max ₹" className="filter-control" aria-label="Maximum price" />
        </div>
        <input type="date" name="from" value={values.from} onChange={set} aria-label="From date" className="filter-control" />
        <input type="date" name="to" value={values.to} onChange={set} aria-label="To date" className="filter-control" />
        <div className="filter-actions">
          <button className="button-primary" type="submit">Search events <span aria-hidden="true">→</span></button>
          <button type="button" onClick={onReset} className="button-secondary">Clear</button>
        </div>
      </div>
    </form>
  );
}