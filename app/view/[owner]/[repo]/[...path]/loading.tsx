export default function Loading() {
  return (
    <div className="p-6">
      <div className="animate-pulse space-y-2">
        <div className="h-6 bg-slate-200 rounded w-40" />
        <div className="h-4 bg-slate-200 rounded w-3/4" />
        <div className="h-4 bg-slate-200 rounded w-1/2" />
      </div>
    </div>
  );
}
