import { Injectable } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../common/prisma.service';
import { ElectionService } from '../election/election.service';

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);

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
      this.prisma.ballot.groupBy({ by: ['candidateId', 'choice'], where: { electionId: e.id }, _count: { _all: true } }),
      this.prisma.candidate.findMany({ where: { electionId: e.id, status: 'APPROVED' }, orderBy: { number: 'asc' }, include: { store: { select: { name: true } } } }),
    ]);
    const totalBallots = grouped.reduce((n, g) => n + g._count._all, 0);
    const base = { election: { title: e.title }, phase: this.election.phaseOf(e), eligible, voted, turnout: pct(voted, eligible), totalBallots };

    if (candidates.length === 1) {
      const c = candidates[0];
      const count = (choice: 'FOR' | 'AGAINST') => grouped.filter((g) => g.candidateId === c.id && g.choice === choice).reduce((n, g) => n + g._count._all, 0);
      const forVotes = count('FOR');
      const againstVotes = count('AGAINST');
      return {
        ...base,
        mode: 'REFERENDUM' as const,
        candidate: { number: c.number, name: c.name, storeName: c.store.name },
        forVotes, againstVotes,
        forPercent: pct(forVotes, totalBallots), againstPercent: pct(againstVotes, totalBallots),
      };
    }

    const byCandidate = new Map<string, number>();
    for (const g of grouped) byCandidate.set(g.candidateId, (byCandidate.get(g.candidateId) ?? 0) + g._count._all);
    return {
      ...base,
      mode: 'CHOICE' as const,
      candidates: candidates.map((c) => {
        const votes = byCandidate.get(c.id) ?? 0;
        return { number: c.number, name: c.name, storeName: c.store.name, votes, percent: pct(votes, totalBallots) };
      }),
    };
  }
}
