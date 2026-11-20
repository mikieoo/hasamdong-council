import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Caddy 뒤에서 실제 클라이언트 IP로 속도 제한이 걸리도록 프록시 1단계를 신뢰한다
  app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '2mb' }); // 명부 CSV 업로드용
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, stopAtFirstError: true }));
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' });
  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();
