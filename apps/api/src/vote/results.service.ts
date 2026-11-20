import { Injectable } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../common/prisma.service';
import { ElectionService } from '../election/election.service';

@Injectable()
export class ResultsService {
  constructor(private prisma: PrismaService, private election: ElectionService, private audit: AuditService) {}

  // 집계 열람: 열람 이력을 남긴다 (투표 중 집계는 선거관리위원만 열람)
  async summary(actor: string) {
    await this.audit.record(actor, 'RESULTS_VIEW');
    const e = await this.election.current();
    if (!e) return { election: null };
    const [eligible, voted, grouped, candidates] = await Promise.all([
      this.prisma.store.count({ where: { active: true } }),
      this.prisma.voteRecord.count({ where: { electionId: e.id } }),
      this.prisma.ballot.groupBy({ by: ['candidateId'], where: { electionId: e.id }, _count: { _all: true } }),
      this.prisma.candidate.findMany({ where: { electionId: e.id, status: 'APPROVED' }, orderBy: { number: 'asc' }, include: { store: { select: { name: true } } } }),
    ]);
    const count = new Map(grouped.map((g) => [g.candidateId, g._count._all]));
    const totalBallots = grouped.reduce((n, g) => n + g._count._all, 0);
    return {
      election: { title: e.title },
      phase: this.election.phaseOf(e),
      eligible, voted,
      turnout: eligible ? Math.round((voted / eligible) * 1000) / 10 : 0,
      totalBallots,
      candidates: candidates.map((c) => {
        const votes = count.get(c.id) ?? 0;
        return { number: c.number, name: c.name, storeName: c.store.name, votes, percent: totalBallots ? Math.round((votes / totalBallots) * 1000) / 10 : 0 };
      }),
    };
  }
}
