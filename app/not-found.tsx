export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-lg text-center">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="mt-4 text-sm text-slate-600">
          The page you requested doesn&apos;t exist. Try returning to the home
          page and submitting a repository URL.
        </p>
      </div>
    </div>
  );
}
