import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminGuard, CurrentAdmin } from '../common/auth/auth.guard';
import { CreateNoticeDto } from './dto/notice.dto';
import { NoticesService } from './notices.service';

// 공개: 조회
@Controller('notices')
export class NoticesController {
  constructor(private svc: NoticesService) {}

  @Get() list() { return this.svc.list(); }
  @Get(':id') get(@Param('id') id: string) { return this.svc.get(id); }
}

// 관리자: 작성·수정·삭제
@Controller('admin/notices')
@UseGuards(AdminGuard)
export class AdminNoticesController {
  constructor(private svc: NoticesService) {}

  @Post() create(@CurrentAdmin() a: string, @Body() dto: CreateNoticeDto) { return this.svc.create(a, dto); }
  @Patch(':id') update(@CurrentAdmin() a: string, @Param('id') id: string, @Body() dto: CreateNoticeDto) { return this.svc.update(a, id, dto); }
  @Delete(':id') remove(@CurrentAdmin() a: string, @Param('id') id: string) { return this.svc.remove(a, id); }
}
