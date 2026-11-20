import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { CommonModule } from './common/common.module';
import { SmsModule } from './sms/sms.module';
import { ElectionModule } from './election/election.module';
import { OtpModule } from './otp/otp.module';
import { CandidatesModule } from './candidates/candidates.module';
import { AdminModule } from './admin/admin.module';
import { VoteModule } from './vote/vote.module';
import { InquiriesModule } from './inquiries/inquiries.module';
import { NoticesModule } from './notices/notices.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    CommonModule, SmsModule, ElectionModule, OtpModule, CandidatesModule, AdminModule, VoteModule, InquiriesModule, NoticesModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
