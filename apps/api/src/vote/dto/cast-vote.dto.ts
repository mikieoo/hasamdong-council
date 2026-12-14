import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const CHOICES = ['FOR', 'AGAINST'] as const;
export type Choice = (typeof CHOICES)[number];

export class CastVoteDto {
  @IsString({ message: '후보를 선택해주세요' })
  @IsNotEmpty({ message: '후보를 선택해주세요' })
  candidateId!: string;

  // 단일 후보(찬반) 투표일 때만 사용
  @IsOptional()
  @IsIn(CHOICES, { message: '찬성 또는 반대를 선택해주세요' })
  choice?: Choice;
}
