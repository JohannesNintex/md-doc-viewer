export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="p-6">
      <h2 className="text-lg font-semibold">Something went wrong</h2>
      <pre className="mt-2 text-sm text-red-600">
        {String(error?.message || 'Unknown error')}
      </pre>
      <button
        onClick={() => reset()}
        className="mt-4 px-3 py-2 bg-slate-800 text-white rounded"
      >
        Retry
      </button>
    </div>
  );
}
