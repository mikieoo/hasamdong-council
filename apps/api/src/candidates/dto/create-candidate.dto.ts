import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateCandidateDto {
  @Transform(trim)
  @IsString({ message: '이름을 확인해주세요' })
  @IsNotEmpty({ message: '이름을 확인해주세요' })
  @MaxLength(30, { message: '이름을 확인해주세요' })
  name!: string;

  @IsOptional() @Transform(trim) @IsString()
  @MaxLength(1000, { message: '글자 수 제한을 초과했습니다' })
  intro: string = '';

  @IsOptional() @Transform(trim) @IsString()
  @MaxLength(3000, { message: '글자 수 제한을 초과했습니다' })
  pledge: string = '';
}
