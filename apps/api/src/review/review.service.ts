import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import type { ReviewResponse } from '@ai-code-review/shared';
import { GithubService } from '../github/github.service';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ReviewService {
  constructor(
    private readonly githubService: GithubService,
    private readonly aiService: AiService,
  ) {}

  async createReview(prUrl: string): Promise<ReviewResponse> {
    const prData = await this.githubService.fetchReviewData(prUrl);
    const aiResult = await this.aiService.reviewCode(
      prData.title,
      prData.repo,
      prData.diff,
    );

    return {
      id: uuidv4(),
      pr: {
        title: prData.title,
        author: prData.author,
        repo: prData.repo,
        url: prData.url,
      },
      summary: aiResult.summary,
      bugs: aiResult.bugs,
      suggestions: aiResult.suggestions,
      testCases: aiResult.testCases,
    };
  }
}
