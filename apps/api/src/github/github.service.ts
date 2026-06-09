import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ParsedGithubUrl } from '@ai-code-review/shared';

export interface PrData {
  title: string;
  author: string;
  repo: string;
  url: string;
  diff: string;
}

@Injectable()
export class GithubService {
  constructor(private readonly config: ConfigService) {}

  parseGithubUrl(inputUrl: string): ParsedGithubUrl {
    const prMatch = inputUrl.match(
      /github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/,
    );

    if (prMatch) {
      return {
        type: 'pr',
        owner: prMatch[1],
        repo: prMatch[2],
        pullNumber: parseInt(prMatch[3], 10),
      };
    }

    const branchMatch = inputUrl.match(
      /github\.com\/([^/]+)\/([^/]+)\/tree\/([^/?#]+)/,
    );

    if (branchMatch) {
      return {
        type: 'branch',
        owner: branchMatch[1],
        repo: branchMatch[2],
        branch: branchMatch[3],
      };
    }

    throw new BadRequestException(
      'Invalid GitHub URL. Use a pull request URL (…/pull/123) or branch URL (…/tree/branch-name).',
    );
  }

  private getHeaders(accept = 'application/vnd.github.v3+json'): Record<string, string> {
    const token = this.config.get<string>('GITHUB_TOKEN');
    const headers: Record<string, string> = {
      Accept: accept,
      'User-Agent': 'ai-code-review-assistant',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  }

  private truncateDiff(diff: string): string {
    const maxDiffLength = 8000;
    return diff.length > maxDiffLength
      ? diff.slice(0, maxDiffLength) + '\n\n... [diff truncated]'
      : diff;
  }

  async fetchReviewData(inputUrl: string): Promise<PrData> {
    const parsed = this.parseGithubUrl(inputUrl);

    if (parsed.type === 'pr') {
      return this.fetchPrData(parsed, inputUrl);
    }

    return this.fetchBranchData(parsed, inputUrl);
  }

  private async fetchPrData(
    parsed: ParsedGithubUrl & { type: 'pr' },
    inputUrl: string,
  ): Promise<PrData> {
    const { owner, repo, pullNumber } = parsed;
    const headers = this.getHeaders();

    const prResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`,
      { headers },
    );

    if (!prResponse.ok) {
      if (prResponse.status === 404) {
        throw new BadRequestException(
          `Pull request #${pullNumber} not found in ${owner}/${repo}. Create a PR on GitHub first, or paste a branch URL like https://github.com/${owner}/${repo}/tree/your-branch`,
        );
      }
      throw new BadRequestException(
        `Failed to fetch PR: ${prResponse.status} ${prResponse.statusText}`,
      );
    }

    const pr = await prResponse.json();

    const diffResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`,
      {
        headers: {
          ...headers,
          Accept: 'application/vnd.github.v3.diff',
        },
      },
    );

    if (!diffResponse.ok) {
      throw new BadRequestException('Failed to fetch PR diff');
    }

    const diff = await diffResponse.text();

    return {
      title: pr.title,
      author: pr.user?.login ?? 'unknown',
      repo: `${owner}/${repo}`,
      url: inputUrl,
      diff: this.truncateDiff(diff),
    };
  }

  private async fetchBranchData(
    parsed: ParsedGithubUrl & { type: 'branch' },
    inputUrl: string,
  ): Promise<PrData> {
    const { owner, repo, branch } = parsed;
    const headers = this.getHeaders();

    const repoResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}`,
      { headers },
    );

    if (!repoResponse.ok) {
      throw new BadRequestException(
        `Repository ${owner}/${repo} not found or is private.`,
      );
    }

    const repoData = await repoResponse.json();
    const baseBranch = repoData.default_branch ?? 'main';

    if (branch === baseBranch) {
      throw new BadRequestException(
        `Branch "${branch}" is the default branch. Compare a feature branch against ${baseBranch}.`,
      );
    }

    const compareResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/compare/${baseBranch}...${branch}`,
      {
        headers: {
          ...headers,
          Accept: 'application/vnd.github.v3.diff',
        },
      },
    );

    if (!compareResponse.ok) {
      throw new BadRequestException(
        `Failed to compare ${baseBranch} with ${branch}: ${compareResponse.status} ${compareResponse.statusText}`,
      );
    }

    const diff = await compareResponse.text();

    if (!diff.trim()) {
      throw new BadRequestException(
        `No changes found between ${baseBranch} and ${branch}.`,
      );
    }

    return {
      title: `Changes on branch ${branch}`,
      author: owner,
      repo: `${owner}/${repo}`,
      url: inputUrl,
      diff: this.truncateDiff(diff),
    };
  }
}
