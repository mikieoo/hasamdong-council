import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

// 감사 로그 기록을 한 곳으로 모은다 (개인정보는 detail 에 넣지 말 것)
@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  record(actor: string, action: string, detail?: Prisma.InputJsonValue, tx: Prisma.TransactionClient = this.prisma) {
    return tx.auditLog.create({ data: { actor, action, detail } });
  }
}
