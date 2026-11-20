import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentVoter, VoterGuard } from '../common/auth/auth.guard';
import type { VoterSession } from '../common/auth/auth.guard';
import { CandidatesService } from './candidates.service';
import { CreateCandidateDto } from './dto/create-candidate.dto';

@Controller('candidates')
@UseGuards(VoterGuard)
export class CandidatesController {
  constructor(private svc: CandidatesService) {}

  @Get('me')
  me(@CurrentVoter() v: VoterSession) { return this.svc.me(v); }

  @Post()
  apply(@CurrentVoter() v: VoterSession, @Body() dto: CreateCandidateDto) { return this.svc.apply(v, dto); }
}
