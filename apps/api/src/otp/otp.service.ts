import { BadRequestException, ForbiddenException, HttpException, Inject, Injectable } from '@nestjs/common';
import { createHmac, randomInt } from 'crypto';
import { PrismaService } from '../common/prisma.service';
import { issueToken } from '../common/token';
import { ElectionService } from '../election/election.service';
import { ConsoleSmsSender, SMS_SENDER } from '../sms/sms.sender';
import type { SmsSender } from '../sms/sms.sender';

const TTL_MS = 3 * 60_000;
const RESEND_MS = 60_000;
const DAILY_LIMIT = 10;
const MAX_ATTEMPTS = 5;

@Injectable()
export class OtpService {
  constructor(private prisma: PrismaService, private election: ElectionService, @Inject(SMS_SENDER) private sms: SmsSender) {}

  // 인증번호는 후보 등록·투표 기간에만 보낸다 (기간 밖 문자 발송 비용 차단)
  private async assertOpen() {
    const e = await this.election.current();
    const phase = e && this.election.phaseOf(e);
    if (phase === 'VOTE' || phase === 'CANDIDATE') return;
    throw new ForbiddenException(phase === 'CLOSED' ? '투표가 마감되었습니다' : '투표 기간이 아닙니다');
  }

  private hash(phone: string, code: string) {
    return createHmac('sha256', process.env.SESSION_SECRET ?? '').update(`${phone}:${code}`).digest('hex');
  }

  async request(phone: string) {
    await this.assertOpen();
    const sp = await this.prisma.storePhone.findUnique({ where: { phone }, include: { store: true } });
    if (!sp || !sp.store.active) throw new BadRequestException('등록되지 않은 번호입니다');

    const now = Date.now();
    const recent = await this.prisma.otpChallenge.findFirst({ where: { phone }, orderBy: { createdAt: 'desc' } });
    if (recent && now - recent.createdAt.getTime() < RESEND_MS) throw new HttpException('잠시 후 다시 요청해주세요 (60초)', 429);
    const today = await this.prisma.otpChallenge.count({ where: { phone, createdAt: { gte: new Date(now - 86_400_000) } } });
    if (today >= DAILY_LIMIT) throw new HttpException('일일 인증 요청 한도를 초과했습니다', 429);

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.prisma.otpChallenge.create({ data: { phone, codeHash: this.hash(phone, code), expiresAt: new Date(now + TTL_MS) } });
    await this.sms.send(phone, `[하삼동커피 협의회] 인증번호 ${code} (3분 이내 입력)`);
    // 로컬 개발 편의: 문자를 실제로 보내지 않는 모드이고 운영 환경이 아닐 때만 화면에 코드를 돌려준다
    const devCode = this.sms instanceof ConsoleSmsSender && process.env.NODE_ENV !== 'production' ? code : undefined;
    return { ok: true, ...(devCode && { devCode }) };
  }

  async verify(phone: string, code: string) {
    const ch = await this.prisma.otpChallenge.findFirst({ where: { phone, usedAt: null }, orderBy: { createdAt: 'desc' } });
    if (!ch || ch.expiresAt.getTime() < Date.now()) throw new BadRequestException('인증번호가 만료되었거나 없습니다');
    if (ch.attempts >= MAX_ATTEMPTS) throw new HttpException('시도 횟수를 초과했습니다. 재발송 해주세요', 429);
    if (ch.codeHash !== this.hash(phone, code)) {
      await this.prisma.otpChallenge.update({ where: { id: ch.id }, data: { attempts: { increment: 1 } } });
      throw new BadRequestException('인증번호가 일치하지 않습니다');
    }
    await this.prisma.otpChallenge.update({ where: { id: ch.id }, data: { usedAt: new Date() } });
    const sp = await this.prisma.storePhone.findUniqueOrThrow({ where: { phone } });
    return { token: issueToken({ kind: 'voter', storeId: sp.storeId, phone }, 30 * 60) };
  }
}
