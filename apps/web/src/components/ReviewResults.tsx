'use client';

import type { ReviewResponse } from '@ai-code-review/shared';

interface ReviewResultsProps {
  review: ReviewResponse;
}

const severityColors: Record<string, string> = {
  critical: 'bg-red-900 text-red-200',
  high: 'bg-orange-900 text-orange-200',
  medium: 'bg-yellow-900 text-yellow-200',
  low: 'bg-gray-700 text-gray-300',
};

export function ReviewResults({ review }: ReviewResultsProps) {
  const isDemoMode = review.summary.startsWith('[Demo mode]');

  return (
    <div className="w-full max-w-4xl space-y-8">
      {isDemoMode && (
        <div className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          Demo mode — add a free{' '}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-amber-100"
          >
            Gemini API key
          </a>{' '}
          to <code className="text-amber-100">apps/api/.env</code> and restart the API
          server.
        </div>
      )}
      <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
        <h2 className="text-xl font-semibold text-white">{review.pr.title}</h2>
        <p className="mt-1 text-sm text-gray-400">
          {review.pr.repo} · by {review.pr.author}
        </p>
        <p className="mt-4 text-gray-300">{review.summary}</p>
      </div>

      <section>
        <h3 className="mb-4 text-lg font-semibold text-white">
          Bugs ({review.bugs.length})
        </h3>
        {review.bugs.length === 0 ? (
          <p className="text-gray-500">No bugs detected.</p>
        ) : (
          <ul className="space-y-3">
            {review.bugs.map((bug, i) => (
              <li
                key={i}
                className="rounded-lg border border-gray-800 bg-gray-900/30 p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${severityColors[bug.severity]}`}
                  >
                    {bug.severity}
                  </span>
                  <span className="text-sm text-gray-400">
                    {bug.file}{bug.line ? `:${bug.line}` : ''}
                  </span>
                </div>
                <p className="text-gray-300">{bug.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-4 text-lg font-semibold text-white">
          Suggestions ({review.suggestions.length})
        </h3>
        {review.suggestions.length === 0 ? (
          <p className="text-gray-500">No suggestions.</p>
        ) : (
          <ul className="space-y-3">
            {review.suggestions.map((s, i) => (
              <li
                key={i}
                className="rounded-lg border border-gray-800 bg-gray-900/30 p-4"
              >
                <span className="text-sm text-gray-400">{s.file}</span>
                <p className="mt-1 text-gray-300">{s.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-4 text-lg font-semibold text-white">
          Test Cases ({review.testCases.length})
        </h3>
        {review.testCases.length === 0 ? (
          <p className="text-gray-500">No test cases generated.</p>
        ) : (
          <ul className="space-y-3">
            {review.testCases.map((tc, i) => (
              <li
                key={i}
                className="rounded-lg border border-gray-800 bg-gray-900/30 p-4"
              >
                <p className="text-gray-300">{tc.description}</p>
                <pre className="mt-2 overflow-x-auto rounded bg-gray-950 p-3 text-sm text-green-400">
                  {tc.code}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
