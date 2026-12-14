// 후보 정보(사진·출마 인사·공약) 설정: 서버 api 컨테이너 안에서 실행
//   node scripts/set-candidate.mjs --code H016 [--photo /tmp/p.jpg | --remove-photo] [--intro-file /tmp/intro.txt] [--pledge-file /tmp/pledge.txt]
// 점포코드로 현재 선거의 후보를 찾아 지정한 항목만 바꾼다. 투표가 시작된 뒤에는 거부한다(공정성).
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import prismaPkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const { PrismaClient } = prismaPkg;
const a = process.argv.slice(2);
const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const fail = (m) => { console.error(`중단: ${m}`); process.exit(1); };
const code = get('--code');
if (!code) fail('--code <점포코드> 가 필요합니다');

const data = {};
if (a.includes('--remove-photo')) data.photo = null;
else if (get('--photo')) {
  const buf = readFileSync(get('--photo'));
  const mime = buf[0] === 0xff && buf[1] === 0xd8 ? 'image/jpeg' : buf.subarray(1, 4).toString() === 'PNG' ? 'image/png' : null;
  if (!mime) fail('사진은 JPEG 또는 PNG 파일만 가능합니다');
  if (buf.length > 300 * 1024) fail(`사진이 너무 큽니다 (${Math.round(buf.length / 1024)}KB > 300KB)`);
  data.photo = `data:${mime};base64,${buf.toString('base64')}`;
}
const text = (k) => readFileSync(get(k), 'utf8').replace(/\r\n/g, '\n').trim();
if (get('--intro-file')) data.intro = text('--intro-file');
if (get('--pledge-file')) data.pledge = text('--pledge-file');
if (!Object.keys(data).length) fail('바꿀 항목(--photo, --remove-photo, --intro-file, --pledge-file)을 지정하세요');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
try {
  const e = await prisma.election.findFirst({ orderBy: { createdAt: 'desc' } });
  if (!e) fail('선거가 없습니다');
  if (await prisma.voteRecord.count({ where: { electionId: e.id } })) fail('이미 투표가 시작되어 후보 정보를 바꿀 수 없습니다');
  const c = await prisma.candidate.findFirst({ where: { electionId: e.id, store: { code } }, include: { store: true } });
  if (!c) fail(`점포코드 ${code} 의 후보가 없습니다`);
  await prisma.candidate.update({ where: { id: c.id }, data });
  const summary = {
    photo: 'photo' in data ? (data.photo ? `${Math.round(data.photo.length / 1024)}KB` : '삭제') : undefined,
    intro: data.intro !== undefined ? `${data.intro.length}자` : undefined,
    pledge: data.pledge !== undefined ? `${data.pledge.length}자` : undefined,
  };
  await prisma.auditLog.create({ data: { actor: 'ops', action: 'CANDIDATE_PROFILE_SET', detail: { code, candidate: c.name, ...summary } } });
  console.log(`설정 완료: ${c.name} (${c.store.name})`, JSON.stringify(summary));
} finally {
  await prisma.$disconnect();
}
