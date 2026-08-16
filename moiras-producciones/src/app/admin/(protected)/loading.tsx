export default function AdminLoading() {
  return (
    <div className="animate-pulse" aria-busy aria-label="Cargando">
      <div className="h-7 w-56 rounded-lg bg-muted mb-8" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
      </div>
      <div className="h-72 rounded-xl bg-muted" />
    </div>
  );
}
