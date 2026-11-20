import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

export type Phase = 'BEFORE' | 'CANDIDATE' | 'REVIEW' | 'VOTE' | 'CLOSED';

@Injectable()
export class ElectionService {
  constructor(private prisma: PrismaService) {}

  async current() {
    return this.prisma.election.findFirst({ orderBy: { createdAt: 'desc' } });
  }

  // 단계는 항상 서버 시각으로 계산한다
  phaseOf(e: { candidateStartAt: Date; candidateEndAt: Date; voteStartAt: Date; voteEndAt: Date }, now = new Date()): Phase {
    if (now < e.candidateStartAt) return 'BEFORE';
    if (now <= e.candidateEndAt) return 'CANDIDATE';
    if (now < e.voteStartAt) return 'REVIEW';
    if (now <= e.voteEndAt) return 'VOTE';
    return 'CLOSED';
  }
}
