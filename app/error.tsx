'use client';
import React from 'react';

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-xl text-center">
        <h1 className="text-2xl font-bold">Unexpected error</h1>
        <p className="mt-4 text-sm text-slate-600">{String(error?.message || 'An unexpected error occurred.')}</p>
        <div className="mt-6">
          <button onClick={() => reset()} className="px-3 py-2 bg-slate-800 text-white rounded">
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}
