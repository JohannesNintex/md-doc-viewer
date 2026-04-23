'use client';

interface ApiErrorPayload {
  code?: string;
  message?: string;
  error?: string;
  rateLimitResetAt?: number;
}

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  // Attempt to surface structured API errors (ApiErrorException may be serialized)
  const errAny = error as Error & ApiErrorPayload;
  let code: string | undefined = errAny?.code;
  let message = String(error?.message || 'Unknown error');
  let resetAt: number | undefined = errAny?.rateLimitResetAt;

  // Some server errors may serialize JSON into the message string
  if (!code && message.startsWith('{')) {
    try {
      const parsed = JSON.parse(message) as ApiErrorPayload;
      code = parsed?.code || code;
      message = parsed?.message || parsed?.error || message;
      resetAt = parsed?.rateLimitResetAt || resetAt;
    } catch {}
  }

  const isRateLimited = code === 'RATE_LIMITED' || /rate limit/i.test(message);

  return (
    <div className="p-6">
      <h2 className="text-lg font-semibold">
        {isRateLimited ? 'Rate limit exceeded' : 'Something went wrong'}
      </h2>
      <div className="mt-2 text-sm text-red-600">
        {isRateLimited ? (
          <>
            <p>{message || 'GitHub API rate limit reached.'}</p>
            {resetAt ? (
              <p className="mt-2 text-sm text-slate-700">
                Retry after: {new Date(resetAt * 1000).toLocaleString()}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-700">
                Please wait a few minutes and try again.
              </p>
            )}
          </>
        ) : (
          <pre className="mt-2 text-sm text-red-600">{message}</pre>
        )}
      </div>
      <button
        onClick={() => reset()}
        className="mt-4 px-3 py-2 bg-slate-800 text-white rounded"
      >
        Retry
      </button>
    </div>
  );
}
