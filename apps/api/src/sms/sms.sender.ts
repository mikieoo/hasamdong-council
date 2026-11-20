import { Logger } from '@nestjs/common';
import { createHmac, randomBytes } from 'crypto';

export interface SmsSender {
  send(to: string, text: string): Promise<void>;
}
export const SMS_SENDER = Symbol('SMS_SENDER');

export class ConsoleSmsSender implements SmsSender {
  private log = new Logger('ConsoleSms');
  async send(to: string, text: string) { this.log.warn(`[DEV SMS] ${to}: ${text}`); }
}

export class SolapiSmsSender implements SmsSender {
  constructor(private key: string, private secret: string, private from: string) {}
  async send(to: string, text: string) {
    const date = new Date().toISOString();
    const salt = randomBytes(16).toString('hex');
    const signature = createHmac('sha256', this.secret).update(date + salt).digest('hex');
    const res = await fetch('https://api.solapi.com/messages/v4/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `HMAC-SHA256 apiKey=${this.key}, date=${date}, salt=${salt}, signature=${signature}`,
      },
      body: JSON.stringify({ message: { to, from: this.from, text } }),
    });
    if (!res.ok) {
      // 응답에서 오류 코드/메시지만 남긴다 (요청 헤더·키는 남기지 않음)
      const body = (await res.json().catch(() => ({}))) as { errorCode?: string; errorMessage?: string };
      throw new Error(`SMS 발송 실패 (${res.status}) ${body.errorCode ?? ''} ${body.errorMessage ?? ''}`.trim());
    }
  }
}

export function createSmsSender(): SmsSender {
  const { SOLAPI_API_KEY: k, SOLAPI_API_SECRET: s, SOLAPI_SENDER: f } = process.env;
  return k && s && f ? new SolapiSmsSender(k, s, f) : new ConsoleSmsSender();
}
