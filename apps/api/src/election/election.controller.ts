import { Controller, Get } from '@nestjs/common';
import { ElectionService } from './election.service';

@Controller('election')
export class ElectionController {
  constructor(private svc: ElectionService) {}

  @Get()
  async get() {
    const e = await this.svc.current();
    if (!e) return { election: null };
    return { election: { title: e.title, candidateStartAt: e.candidateStartAt, candidateEndAt: e.candidateEndAt, voteStartAt: e.voteStartAt, voteEndAt: e.voteEndAt }, phase: this.svc.phaseOf(e), now: new Date() };
  }
}
