import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminGuard, CurrentAdmin } from '../common/auth/auth.guard';
import { ResultsService } from './results.service';

@Controller('admin/results')
@UseGuards(AdminGuard)
export class ResultsController {
  constructor(private svc: ResultsService) {}

  @Get() summary(@CurrentAdmin() actor: string) { return this.svc.summary(actor); }
}
