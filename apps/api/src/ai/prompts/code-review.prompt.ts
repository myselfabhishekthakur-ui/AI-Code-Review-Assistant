export function buildCodeReviewPrompt(
  prTitle: string,
  repo: string,
  diff: string,
): string {
  return `You are an expert senior software engineer performing a code review.

Analyze the following pull request and respond with ONLY valid JSON (no markdown, no code fences).

PR Title: ${prTitle}
Repository: ${repo}

Diff:
${diff}

Respond with this exact JSON structure:
{
  "summary": "2-3 sentence overall review summary",
  "bugs": [
    { "file": "path/to/file.ts", "line": 10, "severity": "high", "message": "description of the bug" }
  ],
  "suggestions": [
    { "file": "path/to/file.ts", "message": "improvement suggestion" }
  ],
  "testCases": [
    { "description": "what this test verifies", "code": "test code snippet" }
  ]
}

Severity levels: critical, high, medium, low.
If no bugs found, return empty bugs array.
Generate 2-3 test cases maximum.
Keep messages concise. Omit line number if unknown.`;
}
