import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminGuard, CurrentAdmin } from '../common/auth/auth.guard';
import { RosterActiveDto } from './dto/roster-active.dto';
import { RosterCsvDto } from './dto/roster-csv.dto';
import { RosterService } from './roster.service';

@Controller('admin/roster')
@UseGuards(AdminGuard)
export class RosterController {
  constructor(private svc: RosterService) {}

  @Post('preview') preview(@Body() b: RosterCsvDto) { return this.svc.preview(b.csv); }
  @Post('commit') commit(@CurrentAdmin() actor: string, @Body() b: RosterCsvDto) { return this.svc.commit(actor, b.csv); }
  @Get() list() { return this.svc.list(); }
  @Patch(':code/active') setActive(@CurrentAdmin() actor: string, @Param('code') code: string, @Body() b: RosterActiveDto) { return this.svc.setActive(actor, code, b.active); }
}
