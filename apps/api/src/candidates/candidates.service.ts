import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../common/audit.service';
import type { VoterSession } from '../common/auth/auth.guard';
import { PrismaService } from '../common/prisma.service';
import { ElectionService } from '../election/election.service';
import type { CreateCandidateDto } from './dto/create-candidate.dto';
import type { ReviewCandidateDto } from './dto/review-candidate.dto';

@Injectable()
export class CandidatesService {
  constructor(private prisma: PrismaService, private election: ElectionService, private audit: AuditService) {}

  // ---- 유권자(점주) 측 ----
  async me(v: VoterSession) {
    const e = await this.election.current();
    const candidate = e && (await this.prisma.candidate.findUnique({ where: { electionId_storeId: { electionId: e.id, storeId: v.storeId } } }));
    const store = await this.prisma.store.findUnique({ where: { id: v.storeId } });
    return {
      store: store && { name: store.name, ownerName: store.ownerName },
      candidate: candidate && { status: candidate.status, name: candidate.name },
    };
  }

  async apply(v: VoterSession, dto: CreateCandidateDto) {
    const e = await this.election.current();
    if (!e) throw new BadRequestException('선거가 준비되지 않았습니다');
    if (this.election.phaseOf(e) !== 'CANDIDATE') throw new ForbiddenException('후보 등록 기간이 아닙니다');
    try {
      const c = await this.prisma.candidate.create({
        data: { electionId: e.id, storeId: v.storeId, phone: v.phone, name: dto.name, intro: dto.intro, pledge: dto.pledge },
      });
      return { id: c.id, status: c.status };
    } catch (err) {
      // (선거, 점포) 유일 제약이 동시 요청까지 막아준다
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ConflictException('이미 후보 등록을 신청했습니다');
      throw err;
    }
  }

  // ---- 관리자 측 ----
  async listForAdmin() {
    const rows = await this.prisma.candidate.findMany({ orderBy: { createdAt: 'asc' }, include: { store: true } });
    return rows.map((c) => ({
      id: c.id, name: c.name, phone: c.phone, intro: c.intro, pledge: c.pledge,
      status: c.status, number: c.number, createdAt: c.createdAt,
      store: { code: c.store.code, name: c.store.name, ownerName: c.store.ownerName },
    }));
  }

  async review(actor: string, id: string, dto: ReviewCandidateDto) {
    const cur = await this.prisma.candidate.findUnique({ where: { id } });
    if (!cur) throw new NotFoundException();
    const number = dto.status === 'APPROVED' ? dto.number ?? null : null;
    try {
      const u = await this.prisma.candidate.update({ where: { id }, data: { status: dto.status, number } });
      await this.audit.record(actor, 'CANDIDATE_REVIEW', { id, from: cur.status, to: u.status, number: u.number });
      return { id: u.id, status: u.status, number: u.number };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new BadRequestException('이미 사용 중인 기호입니다');
      throw err;
    }
  }
}
