import { IsIn } from 'class-validator';

export const INQUIRY_STATUSES = ['RECEIVED', 'CONTACTED', 'APPROVED', 'REJECTED'] as const;

export class UpdateInquiryDto {
  @IsIn(INQUIRY_STATUSES, { message: '상태값 오류' })
  status!: (typeof INQUIRY_STATUSES)[number];
}
