/**
 * Shown the moment an admin nav link is clicked, while the server renders the
 * page. Every admin page is dynamic (auth + live data), so without this the
 * click appeared to do nothing until the whole page arrived.
 */
export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-md bg-muted" />
        <div className="h-4 w-72 max-w-full rounded-md bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 rounded-xl border bg-muted/40" />
        ))}
      </div>
      <div className="h-64 rounded-xl border bg-muted/40" />
    </div>
  );
}
