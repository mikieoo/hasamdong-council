import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { isKrMobile, normalizePhone } from '../common/phone';
import { OtpService } from './otp.service';

@Controller('auth/otp')
export class OtpController {
  constructor(private svc: OtpService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('request')
  request(@Body() b: { phone: string }) {
    const phone = normalizePhone(String(b?.phone ?? ''));
    if (!isKrMobile(phone)) throw new BadRequestException('휴대폰 번호 형식이 올바르지 않습니다');
    return this.svc.request(phone);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('verify')
  verify(@Body() b: { phone: string; code: string }) {
    const phone = normalizePhone(String(b?.phone ?? ''));
    const code = String(b?.code ?? '');
    if (!isKrMobile(phone) || !/^\d{6}$/.test(code)) throw new BadRequestException('입력값이 올바르지 않습니다');
    return this.svc.verify(phone, code);
  }
}
