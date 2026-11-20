import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../common/prisma.service';
import type { CreateNoticeDto } from './dto/notice.dto';

@Injectable()
export class NoticesService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  // 목록에는 본문을 싣지 않는다
  list() {
    return this.prisma.notice.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, title: true, createdAt: true } });
  }

  async get(id: string) {
    const n = await this.prisma.notice.findUnique({ where: { id } });
    if (!n) throw new NotFoundException('공지사항을 찾을 수 없습니다');
    return n;
  }

  async create(actor: string, dto: CreateNoticeDto) {
    const n = await this.prisma.notice.create({ data: dto });
    await this.audit.record(actor, 'NOTICE_CREATE', { id: n.id, title: n.title });
    return n;
  }

  async update(actor: string, id: string, dto: CreateNoticeDto) {
    await this.get(id);
    const n = await this.prisma.notice.update({ where: { id }, data: dto });
    await this.audit.record(actor, 'NOTICE_UPDATE', { id, title: n.title });
    return n;
  }

  async remove(actor: string, id: string) {
    const n = await this.get(id);
    await this.prisma.notice.delete({ where: { id } });
    await this.audit.record(actor, 'NOTICE_DELETE', { id, title: n.title });
    return { ok: true };
  }
}
