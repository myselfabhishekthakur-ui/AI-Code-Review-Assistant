import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ReviewResponse } from '@ai-code-review/shared';
import { buildCodeReviewPrompt } from './prompts/code-review.prompt';

interface AiReviewResult {
  summary: string;
  bugs: ReviewResponse['bugs'];
  suggestions: ReviewResponse['suggestions'];
  testCases: ReviewResponse['testCases'];
}

/** Models with free-tier access (try in order until one works). */
const FALLBACK_MODELS = [
  'gemini-1.5-flash',
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
];

const REVIEW_JSON_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    bugs: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          file: { type: 'STRING' },
          line: { type: 'INTEGER' },
          severity: { type: 'STRING' },
          message: { type: 'STRING' },
        },
        required: ['file', 'severity', 'message'],
      },
    },
    suggestions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          file: { type: 'STRING' },
          message: { type: 'STRING' },
        },
        required: ['file', 'message'],
      },
    },
    testCases: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          description: { type: 'STRING' },
          code: { type: 'STRING' },
        },
        required: ['description', 'code'],
      },
    },
  },
  required: ['summary', 'bugs', 'suggestions', 'testCases'],
};

@Injectable()
export class AiService {
  constructor(private readonly config: ConfigService) {}

  async reviewCode(
    prTitle: string,
    repo: string,
    diff: string,
  ): Promise<AiReviewResult> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY')?.trim();

    if (!apiKey) {
      return this.mockReview(prTitle, repo);
    }

    const configuredModel = this.config.get<string>('GEMINI_MODEL')?.trim();
    const models = configuredModel
      ? [configuredModel, ...FALLBACK_MODELS.filter((m) => m !== configuredModel)]
      : FALLBACK_MODELS;

    const prompt = buildCodeReviewPrompt(prTitle, repo, diff);
    let lastError = 'All Gemini models failed';

    for (const model of models) {
      try {
        return await this.callGemini(apiKey, model, prompt);
      } catch (error) {
        lastError =
          error instanceof Error ? error.message : 'Unknown AI error';

        if (this.shouldTryNextModel(lastError)) {
          continue;
        }

        throw new InternalServerErrorException(lastError);
      }
    }

    throw new InternalServerErrorException(
      `${lastError}. Free tier quota may be exhausted — wait 1 minute and retry, or create a new key at https://aistudio.google.com/apikey`,
    );
  }

  private shouldTryNextModel(message: string): boolean {
    const retryable = [
      '429',
      '503',
      'quota',
      'RESOURCE_EXHAUSTED',
      'high demand',
      '404',
      'invalid response',
      'blocked',
      'MAX_TOKENS',
      'JSON',
      'empty response',
    ];
    return retryable.some((token) => message.includes(token));
  }

  private async callGemini(
    apiKey: string,
    model: string,
    prompt: string,
  ): Promise<AiReviewResult> {
    try {
      return await this.requestGemini(apiKey, model, prompt, true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown AI error';

      if (
        message.includes('400') ||
        message.includes('invalid response') ||
        message.includes('empty response')
      ) {
        return await this.requestGemini(apiKey, model, prompt, false);
      }

      throw error;
    }
  }

  private async requestGemini(
    apiKey: string,
    model: string,
    prompt: string,
    useJsonSchema: boolean,
  ): Promise<AiReviewResult> {
    const generationConfig: Record<string, unknown> = {
      temperature: 0.2,
      maxOutputTokens: 4096,
    };

    if (useJsonSchema) {
      generationConfig.responseMimeType = 'application/json';
      generationConfig.responseSchema = REVIEW_JSON_SCHEMA;
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig,
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(this.formatGeminiError(response.status, errText, model));
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const finishReason = candidate?.finishReason ?? 'unknown';
    const text = candidate?.content?.parts?.[0]?.text ?? '';

    if (!text.trim()) {
      throw new Error(
        `Model ${model} returned empty response (finishReason: ${finishReason})`,
      );
    }

    if (finishReason === 'SAFETY') {
      throw new Error(`Model ${model} blocked response (safety filter)`);
    }

    try {
      return this.parseReviewJson(text, model);
    } catch {
      throw new Error(`Model ${model} returned invalid response`);
    }
  }

  private parseReviewJson(text: string, model: string): AiReviewResult {
    const cleaned = text
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`Model ${model} returned invalid response`);
    }

    const parsed = JSON.parse(jsonMatch[0]) as Partial<AiReviewResult>;

    return {
      summary: parsed.summary ?? 'No summary provided.',
      bugs: Array.isArray(parsed.bugs) ? parsed.bugs : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      testCases: Array.isArray(parsed.testCases) ? parsed.testCases : [],
    };
  }

  private formatGeminiError(
    status: number,
    body: string,
    model: string,
  ): string {
    let message = body;
    try {
      const data = JSON.parse(body);
      message = data.error?.message ?? body;
    } catch {
      // use raw body
    }

    if (status === 429) {
      return `429 quota exceeded for ${model}. ${message}`;
    }

    if (status === 403) {
      return `403 API key invalid or restricted. Check GEMINI_API_KEY in apps/api/.env`;
    }

    return `AI API error ${status} (${model}): ${message.slice(0, 200)}`;
  }

  private mockReview(prTitle: string, repo: string): AiReviewResult {
    return {
      summary: `[Demo mode] Review for "${prTitle}" in ${repo}. Add GEMINI_API_KEY to enable real AI reviews.`,
      bugs: [
        {
          file: 'src/example.ts',
          line: 42,
          severity: 'medium',
          message:
            'Demo: Potential null reference — add a guard before accessing the value.',
        },
      ],
      suggestions: [
        {
          file: 'src/example.ts',
          message:
            'Demo: Consider extracting this logic into a reusable utility function.',
        },
      ],
      testCases: [
        {
          description: 'Demo: Should handle empty input gracefully',
          code: 'it("returns empty array for empty input", () => {\n  expect(process([])).toEqual([]);\n});',
        },
        {
          description: 'Demo: Should throw on invalid input',
          code: 'it("throws on null input", () => {\n  expect(() => process(null)).toThrow();\n});',
        },
      ],
    };
  }
}
