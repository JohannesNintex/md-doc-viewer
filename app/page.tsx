import UrlForm from '../components/url-form';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-3xl w-full">
        <h1 className="text-2xl font-semibold mb-4">GitHub Docs Viewer</h1>
        <p className="mb-4 text-slate-600">
          Enter a GitHub directory URL to explore its markdown documentation.
        </p>
        <UrlForm />
      </div>
    </main>
  );
}
