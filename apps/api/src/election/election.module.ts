import { Global, Module } from '@nestjs/common';
import { ElectionController } from './election.controller';
import { ElectionService } from './election.service';

@Global()
@Module({ controllers: [ElectionController], providers: [ElectionService], exports: [ElectionService] })
export class ElectionModule {}
