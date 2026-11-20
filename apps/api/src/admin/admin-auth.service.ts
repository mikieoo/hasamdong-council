import { HttpException, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../common/prisma.service';
import { issueToken } from '../common/token';

const ADMIN_TOKEN_TTL_SEC = 8 * 3600;

@Injectable()
export class AdminAuthService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async login(username: string, password: string) {
    const a = await this.prisma.admin.findUnique({ where: { username } });
    const ok = a && (await argon2.verify(a.passwordHash, password));
    if (!ok) throw new HttpException('아이디 또는 비밀번호가 올바르지 않습니다', 401);
    await this.audit.record(a.username, 'ADMIN_LOGIN');
    return { token: issueToken({ kind: 'admin', username: a.username }, ADMIN_TOKEN_TTL_SEC) };
  }
}
