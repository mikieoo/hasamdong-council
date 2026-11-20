import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateNoticeDto {
  @Transform(trim) @IsString({ message: '제목을 입력해주세요' }) @IsNotEmpty({ message: '제목을 입력해주세요' })
  @MaxLength(100, { message: '제목은 100자 이내로 입력해주세요' })
  title!: string;

  @Transform(trim) @IsString({ message: '내용을 입력해주세요' }) @IsNotEmpty({ message: '내용을 입력해주세요' })
  @MaxLength(10000, { message: '내용은 10,000자 이내로 입력해주세요' })
  body!: string;
}
