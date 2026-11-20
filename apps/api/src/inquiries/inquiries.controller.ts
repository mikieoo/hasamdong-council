import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AdminGuard, CurrentAdmin } from '../common/auth/auth.guard';
import { CreateInquiryDto } from './dto/create-inquiry.dto';
import { UpdateInquiryDto } from './dto/update-inquiry.dto';
import { InquiriesService } from './inquiries.service';

// 공개: 가입문의 접수 (스팸 방지를 위해 IP당 분당 5회)
@Controller('inquiries')
export class InquiriesController {
  constructor(private svc: InquiriesService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  create(@Body() dto: CreateInquiryDto) { return this.svc.create(dto); }
}

@Controller('admin/inquiries')
@UseGuards(AdminGuard)
export class AdminInquiriesController {
  constructor(private svc: InquiriesService) {}

  @Get() list() { return this.svc.list(); }

  @Patch(':id')
  update(@CurrentAdmin() actor: string, @Param('id') id: string, @Body() dto: UpdateInquiryDto) {
    return this.svc.updateStatus(actor, id, dto);
  }
}
