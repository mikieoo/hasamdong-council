import { Module } from '@nestjs/common';
import { ResultsController } from './results.controller';
import { ResultsService } from './results.service';
import { VoteController } from './vote.controller';
import { VoteService } from './vote.service';

@Module({ controllers: [VoteController, ResultsController], providers: [VoteService, ResultsService] })
export class VoteModule {}
