import { IsString, IsUrl, Matches } from 'class-validator';

export class CreateReviewDto {
  @IsString()
  @IsUrl({}, { message: 'prUrl must be a valid URL' })
  @Matches(
    /github\.com\/[^/]+\/[^/]+\/(pull\/\d+|tree\/[^/?#]+)/,
    {
      message:
        'URL must be a GitHub pull request (…/pull/123) or branch (…/tree/branch-name)',
    },
  )
  prUrl!: string;
}
