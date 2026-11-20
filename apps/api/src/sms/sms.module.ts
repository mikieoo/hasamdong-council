import { Global, Module } from '@nestjs/common';
import { SMS_SENDER, createSmsSender } from './sms.sender';

@Global()
@Module({
  providers: [{ provide: SMS_SENDER, useFactory: createSmsSender }],
  exports: [SMS_SENDER],
})
export class SmsModule {}
