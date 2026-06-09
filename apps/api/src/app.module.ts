import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GithubModule } from './github/github.module';
import { AiModule } from './ai/ai.module';
import { ReviewModule } from './review/review.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GithubModule,
    AiModule,
    ReviewModule,
  ],
})
export class AppModule {}
