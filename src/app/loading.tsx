export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-4">
      <div className="h-9 w-1/2 rounded bg-panel" />
      <div className="h-72 rounded bg-panel" />
      <div className="h-24 rounded bg-panel" />
    </div>
  );
}
