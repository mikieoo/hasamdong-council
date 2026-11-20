import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { VoterSession } from '../common/auth/auth.guard';
import { PrismaService } from '../common/prisma.service';
import { ElectionService } from '../election/election.service';

@Injectable()
export class VoteService {
  constructor(private prisma: PrismaService, private election: ElectionService) {}

  private async openElection() {
    const e = await this.election.current();
    if (!e) throw new BadRequestException('선거가 준비되지 않았습니다');
    if (this.election.phaseOf(e) !== 'VOTE') throw new ForbiddenException('투표 기간이 아닙니다');
    return e;
  }

  // 투표 화면: 승인된 후보만 노출 (기호 순). 이미 투표했는지도 알려준다.
  async ballotSheet(v: VoterSession) {
    const e = await this.openElection();
    const [candidates, voted, store] = await Promise.all([
      this.prisma.candidate.findMany({
        where: { electionId: e.id, status: 'APPROVED' },
        orderBy: { number: 'asc' },
        select: { id: true, number: true, name: true, intro: true, pledge: true, store: { select: { name: true } } },
      }),
      this.prisma.voteRecord.findUnique({ where: { electionId_storeId: { electionId: e.id, storeId: v.storeId } } }),
      this.prisma.store.findUnique({ where: { id: v.storeId } }),
    ]);
    return {
      title: e.title,
      voteEndAt: e.voteEndAt,
      store: store && { name: store.name, ownerName: store.ownerName },
      hasVoted: !!voted,
      candidates: candidates.map((c) => ({ id: c.id, number: c.number, name: c.name, intro: c.intro, pledge: c.pledge, storeName: c.store.name })),
    };
  }

  // 투표: 한 트랜잭션에서 VoteRecord(누가 투표했는가)와 Ballot(무엇에 투표했는가)을 만든다.
  // 두 테이블 사이에는 연결 키도, 시각도 없다. 중복 투표는 (선거, 점포) 유일 제약이 DB에서 차단한다.
  async cast(v: VoterSession, candidateId: string) {
    const e = await this.openElection();
    const store = await this.prisma.store.findUnique({ where: { id: v.storeId } });
    if (!store?.active) throw new ForbiddenException('투표 자격이 없습니다');
    const candidate = await this.prisma.candidate.findFirst({ where: { id: candidateId, electionId: e.id, status: 'APPROVED' } });
    if (!candidate) throw new BadRequestException('선택할 수 없는 후보입니다');
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.voteRecord.create({ data: { electionId: e.id, storeId: v.storeId } });
        await tx.ballot.create({ data: { electionId: e.id, candidateId: candidate.id } });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ConflictException('이미 투표하셨습니다');
      throw err;
    }
    return { ok: true };
  }
}
