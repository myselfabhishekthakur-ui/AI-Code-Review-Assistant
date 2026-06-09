'use client';

import { useState } from 'react';

interface PrInputFormProps {
  onSubmit: (prUrl: string) => void;
  isLoading: boolean;
}

export function PrInputForm({ onSubmit, isLoading }: PrInputFormProps) {
  const [prUrl, setPrUrl] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (prUrl.trim()) onSubmit(prUrl.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl">
      <label htmlFor="pr-url" className="block text-sm font-medium text-gray-300 mb-2">
        GitHub PR or branch URL
      </label>
      <div className="flex gap-3">
        <input
          id="pr-url"
          type="url"
          value={prUrl}
          onChange={(e) => setPrUrl(e.target.value)}
          placeholder="https://github.com/owner/repo/tree/branch-name"
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          disabled={isLoading}
          required
        />
        <button
          type="submit"
          disabled={isLoading || !prUrl.trim()}
          className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Reviewing…' : 'Review Code'}
        </button>
      </div>
    </form>
  );
}
