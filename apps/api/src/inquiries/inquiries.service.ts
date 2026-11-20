import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../common/prisma.service';
import type { CreateInquiryDto } from './dto/create-inquiry.dto';
import type { UpdateInquiryDto } from './dto/update-inquiry.dto';

@Injectable()
export class InquiriesService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async create(dto: CreateInquiryDto) {
    // 같은 연락처로 처리 전(접수) 상태의 문의가 있으면 중복 접수를 막는다
    const dup = await this.prisma.inquiry.findFirst({ where: { phone: dto.phone, status: 'RECEIVED' } });
    if (dup) throw new ConflictException('이미 접수된 문의가 있습니다. 담당자가 확인 후 연락드립니다');
    await this.prisma.inquiry.create({ data: { storeName: dto.storeName, ownerName: dto.ownerName, phone: dto.phone, agreed: true } });
    return { ok: true };
  }

  list() {
    return this.prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateStatus(actor: string, id: string, dto: UpdateInquiryDto) {
    const cur = await this.prisma.inquiry.findUnique({ where: { id } });
    if (!cur) throw new NotFoundException();
    const u = await this.prisma.inquiry.update({ where: { id }, data: { status: dto.status } });
    await this.audit.record(actor, 'INQUIRY_STATUS', { id, from: cur.status, to: u.status }); // 연락처 등 개인정보는 남기지 않음
    return { id: u.id, status: u.status };
  }
}
