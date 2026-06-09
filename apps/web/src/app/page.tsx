'use client';

import { useState } from 'react';
import type { ReviewResponse } from '@ai-code-review/shared';
import { createReview } from '@/lib/api-client';
import { PrInputForm } from '@/components/PrInputForm';
import { ReviewResults } from '@/components/ReviewResults';

export default function Home() {
  const [review, setReview] = useState<ReviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleReview(prUrl: string) {
    setIsLoading(true);
    setError(null);
    setReview(null);

    try {
      const result = await createReview({ prUrl });
      setReview(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen px-6 py-16">
      <div className="mx-auto max-w-5xl">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white">
            AI Code Review Assistant
          </h1>
          <p className="mt-3 text-gray-400">
            Paste a GitHub PR or branch URL — get bugs, improvements, and test cases
          </p>
        </header>

        <div className="flex flex-col items-center gap-10">
          <PrInputForm onSubmit={handleReview} isLoading={isLoading} />

          {error && (
            <div className="w-full max-w-2xl rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-sm text-red-200">
              <p className="font-medium">Review failed</p>
              <p className="mt-1 break-words">{error}</p>
              {error.includes('429') || error.includes('quota') ? (
                <p className="mt-2 text-red-300/80">
                  Free tier limit hit — wait 60 seconds and retry, or set{' '}
                  <code className="text-red-100">GEMINI_MODEL=gemini-1.5-flash</code>{' '}
                  in <code className="text-red-100">apps/api/.env</code>.
                </p>
              ) : null}
            </div>
          )}

          {isLoading && (
            <div className="flex items-center gap-3 text-gray-400">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-600 border-t-blue-500" />
              Fetching PR and running AI review…
            </div>
          )}

          {review && <ReviewResults review={review} />}
        </div>
      </div>
    </main>
  );
}
