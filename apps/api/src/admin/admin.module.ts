import { Module } from '@nestjs/common';
import { CandidatesModule } from '../candidates/candidates.module';
import { AdminAuthService } from './admin-auth.service';
import { AdminController } from './admin.controller';
import { RosterController } from './roster.controller';
import { RosterService } from './roster.service';

@Module({
  imports: [CandidatesModule],
  controllers: [AdminController, RosterController],
  providers: [AdminAuthService, RosterService],
})
export class AdminModule {}
