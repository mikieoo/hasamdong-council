import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CandidatesService } from '../candidates/candidates.service';
import { ReviewCandidateDto } from '../candidates/dto/review-candidate.dto';
import { AdminGuard, CurrentAdmin } from '../common/auth/auth.guard';
import { AdminAuthService } from './admin-auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('admin')
export class AdminController {
  constructor(private auth: AdminAuthService, private candidates: CandidatesService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  login(@Body() b: LoginDto) { return this.auth.login(b.username, b.password); }

  @UseGuards(AdminGuard)
  @Get('candidates')
  list() { return this.candidates.listForAdmin(); }

  @UseGuards(AdminGuard)
  @Patch('candidates/:id')
  review(@CurrentAdmin() actor: string, @Param('id') id: string, @Body() b: ReviewCandidateDto) {
    return this.candidates.review(actor, id, b);
  }
}
