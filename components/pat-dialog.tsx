'use client';
import React, { useState } from 'react';

export default function PatDialog({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (pat: string) => void;
}) {
  const [value, setValue] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow max-w-md w-full">
        <h3 className="text-lg font-semibold mb-2">Personal Access Token</h3>
        <p className="text-sm mb-4">
          Enter a GitHub Personal Access Token (in-memory only) to access
          private repositories.
        </p>
        <input
          autoFocus
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="ghp_..."
          aria-label="Personal access token"
          className="w-full border rounded px-3 py-2 mb-4"
        />
        <div className="flex justify-end gap-2">
          <button className="px-3 py-2" onClick={onClose}>
            Cancel
          </button>
          <button
            className="px-4 py-2 bg-slate-800 text-white rounded"
            onClick={() => {
              onSubmit(value);
              setValue('');
            }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
