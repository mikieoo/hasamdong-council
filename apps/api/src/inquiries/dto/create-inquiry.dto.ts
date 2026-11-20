import { Transform } from 'class-transformer';
import { Equals, IsBoolean, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { normalizePhone } from '../../common/phone';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const digits = ({ value }: { value: unknown }) => (typeof value === 'string' ? normalizePhone(value) : value);

export class CreateInquiryDto {
  @Transform(trim) @IsString({ message: '가맹점명을 입력해주세요' }) @IsNotEmpty({ message: '가맹점명을 입력해주세요' })
  @MaxLength(50, { message: '가맹점명은 50자 이내로 입력해주세요' })
  storeName!: string;

  @Transform(trim) @IsString({ message: '점주명을 입력해주세요' }) @IsNotEmpty({ message: '점주명을 입력해주세요' })
  @MaxLength(30, { message: '점주명은 30자 이내로 입력해주세요' })
  ownerName!: string;

  @Transform(digits) @Matches(/^01[016789]\d{7,8}$/, { message: '연락처 형식이 올바르지 않습니다' })
  phone!: string;

  // 개인정보 수집 및 월회비 안내 동의는 필수
  @IsBoolean({ message: '개인정보 수집 및 월회비 안내에 동의해주세요' })
  @Equals(true, { message: '개인정보 수집 및 월회비 안내에 동의해주세요' })
  agreed!: boolean;
}
