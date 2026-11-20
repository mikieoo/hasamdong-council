import { IsNotEmpty, IsString } from 'class-validator';

export class CastVoteDto {
  @IsString({ message: '후보를 선택해주세요' })
  @IsNotEmpty({ message: '후보를 선택해주세요' })
  candidateId!: string;
}
