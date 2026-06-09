export interface ParsedPrUrl {
  owner: string;
  repo: string;
  pullNumber: number;
}

export interface ParsedBranchUrl {
  owner: string;
  repo: string;
  branch: string;
}

export type ParsedGithubUrl =
  | { type: 'pr'; owner: string; repo: string; pullNumber: number }
  | { type: 'branch'; owner: string; repo: string; branch: string };
