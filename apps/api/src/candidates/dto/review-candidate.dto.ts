import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export const REVIEW_STATUSES = ['APPROVED', 'REJECTED', 'PENDING'] as const;

export class ReviewCandidateDto {
  @IsIn(REVIEW_STATUSES, { message: '상태값 오류' })
  status!: (typeof REVIEW_STATUSES)[number];

  @IsOptional()
  @IsInt({ message: '기호는 1 이상의 정수' })
  @Min(1, { message: '기호는 1 이상의 정수' })
  number?: number | null;
}
