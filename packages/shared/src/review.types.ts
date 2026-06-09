export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface BugFinding {
  file: string;
  line?: number;
  severity: FindingSeverity;
  message: string;
}

export interface Suggestion {
  file: string;
  message: string;
}

export interface TestCase {
  description: string;
  code: string;
}

export interface PrInfo {
  title: string;
  author: string;
  repo: string;
  url: string;
}

export interface ReviewResponse {
  id: string;
  pr: PrInfo;
  summary: string;
  bugs: BugFinding[];
  suggestions: Suggestion[];
  testCases: TestCase[];
}

export interface CreateReviewRequest {
  prUrl: string;
}
