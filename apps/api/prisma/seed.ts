import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// 개발용 시드: 가짜 명부 + 선거 일정 + 관리자. 운영 DB에서는 실행하지 말 것.
async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('production 에서는 시드를 실행할 수 없습니다');
  const kst = (s: string) => new Date(s + '+09:00');
  await prisma.election.deleteMany();
  await prisma.election.create({ data: {
    title: '하삼동커피 전국 가맹점주 협의회 차기 회장 선거',
    candidateStartAt: kst('2026-11-21T00:00:00'), candidateEndAt: kst('2026-11-25T16:00:00'),
    voteStartAt: kst('2026-12-15T08:00:00'), voteEndAt: kst('2026-12-16T16:00:00'),
  } });
  const testPhone = process.env.SEED_TEST_PHONE; // 본인 번호로 실제 SMS 테스트할 때만 지정
  for (let i = 1; i <= 5; i++) {
    const phone = i === 1 && testPhone ? testPhone : `0100000000${i}`;
    await prisma.store.upsert({
      where: { code: `T${i}` }, update: {},
      create: { code: `T${i}`, name: `테스트점 ${i}`, ownerName: `점주${i}`, phones: { create: { phone } } },
    });
  }
  const pw = process.env.SEED_ADMIN_PASSWORD;
  if (!pw) throw new Error('SEED_ADMIN_PASSWORD 환경변수를 지정하세요');
  await prisma.admin.upsert({ where: { username: 'admin' }, update: { passwordHash: await argon2.hash(pw) }, create: { username: 'admin', passwordHash: await argon2.hash(pw) } });
  console.log('seed done');
}
main().finally(() => prisma.$disconnect());
