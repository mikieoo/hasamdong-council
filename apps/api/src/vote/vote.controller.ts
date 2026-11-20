import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentVoter, VoterGuard } from '../common/auth/auth.guard';
import type { VoterSession } from '../common/auth/auth.guard';
import { CastVoteDto } from './dto/cast-vote.dto';
import { VoteService } from './vote.service';

@Controller('vote')
@UseGuards(VoterGuard)
export class VoteController {
  constructor(private svc: VoteService) {}

  @Get('ballot')
  ballot(@CurrentVoter() v: VoterSession) { return this.svc.ballotSheet(v); }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  cast(@CurrentVoter() v: VoterSession, @Body() b: CastVoteDto) { return this.svc.cast(v, b.candidateId); }
}
