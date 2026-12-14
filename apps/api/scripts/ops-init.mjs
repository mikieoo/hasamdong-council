// 운영 초기 데이터 설정: 선거 일정, 유권자 명부 교체, 단일 후보, 관리자 계정
//
// 사용 (서버, api 컨테이너 안에서):
//   node scripts/ops-init.mjs --csv /tmp/roster.csv --candidate-code H016 --candidate-name 김용군 [--candidate-intro "..."] [--admin admin]
//   위 명령은 바뀔 내용을 건수로만 보여준다(dry-run). 확인 후 같은 명령 끝에 --apply 를 붙여 실제 반영한다.
//
// 안전장치
// - 투표 기록이 하나라도 있으면 아무것도 바꾸지 않는다(투표 시작 후 명부·후보 변경 금지).
// - 모든 변경은 한 트랜잭션. 중간에 실패하면 전부 취소된다.
// - 명부에 없는 기존 점포는 삭제하지 않고 비활성화한다(인증·투표 불가).
// - 휴대폰 번호는 화면에 출력하지 않는다.
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import prismaPkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import { parseRoster } from '../dist/admin/roster.parser.js';

const { PrismaClient } = prismaPkg;

// 선거관리위원회 공고(2026-11-19) 기준 일정, KST
const ELECTION = {
  title: '하삼동커피 전국 가맹점주 협의회 차기 회장 선거',
  candidateStartAt: new Date('2026-11-21T00:00:00+09:00'),
  candidateEndAt: new Date('2026-11-25T16:00:00+09:00'),
  voteStartAt: new Date('2026-12-15T08:00:00+09:00'),
  voteEndAt: new Date('2026-12-16T16:00:00+09:00'),
};

function args() {
  const a = process.argv.slice(2);
  const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  return {
    csv: get('--csv'),
    candidateCode: get('--candidate-code'),
    candidateName: get('--candidate-name'),
    candidateIntro: get('--candidate-intro') ?? '',
    admin: get('--admin'),
    apply: a.includes('--apply'),
  };
}

const kst = (d) => d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hour12: false });
const fail = (msg) => { console.error(`\n중단: ${msg}`); process.exit(1); };

// 입력 내용을 화면에 표시하지 않고 여러 질문을 차례로 받는다 (입력 스트림 하나로)
async function askHidden(questions) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
  rl._writeToOutput = () => {}; // 입력한 글자를 화면에 표시하지 않는다
  const lines = rl[Symbol.asyncIterator](); // 먼저 들어온 줄도 순서대로 보관된다
  const answers = [];
  for (const q of questions) {
    process.stdout.write(q);
    const { value, done } = await lines.next();
    process.stdout.write('\n');
    if (done) { rl.close(); fail('입력이 끝났습니다'); }
    answers.push(value);
  }
  rl.close();
  return answers;
}

async function main() {
  const o = args();
  if (!o.csv) fail('--csv <명부 CSV 경로> 가 필요합니다');
  if (!o.candidateCode || !o.candidateName) fail('--candidate-code 와 --candidate-name 이 필요합니다');

  const { stores, errors, rowCount } = parseRoster(readFileSync(o.csv, 'utf8'));
  if (errors.length) {
    for (const e of errors.slice(0, 30)) console.error(`  ${e.line}행: ${e.message}`);
    fail(`명부 CSV 오류 ${errors.length}건`);
  }
  const cand = stores.find((s) => s.code === o.candidateCode);
  if (!cand) fail(`후보 점포코드(${o.candidateCode})가 명부에 없습니다`);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const [votes, ballots] = await Promise.all([prisma.voteRecord.count(), prisma.ballot.count()]);
    if (votes || ballots) fail(`이미 투표 기록이 있습니다(VoteRecord ${votes}, Ballot ${ballots}). 투표 시작 후에는 이 스크립트를 쓰지 않습니다`);

    // ---- 계획 계산 ----
    const existing = await prisma.store.findMany({ select: { id: true, code: true, active: true } });
    const byCode = new Map(existing.map((s) => [s.code, s]));
    const csvCodes = new Set(stores.map((s) => s.code));
    const csvPhones = stores.flatMap((s) => s.phones.map((p) => [p, s.code]));
    const dbPhones = await prisma.storePhone.findMany({ where: { phone: { in: csvPhones.map(([p]) => p) } }, include: { store: { select: { code: true } } } });
    const phoneCode = new Map(csvPhones);
    const moved = dbPhones.filter((sp) => sp.store.code !== phoneCode.get(sp.phone)).length;
    const toDeactivate = existing.filter((s) => s.active && !csvCodes.has(s.code));
    const elections = await prisma.election.findMany({ orderBy: { createdAt: 'desc' } });
    const admins = await prisma.admin.count();

    console.log('== 명부');
    console.log(`  CSV: ${rowCount}행 → 유권자 ${stores.length}명, 휴대폰 ${csvPhones.length}개`);
    const multi = stores.filter((s) => s.phones.length > 1);
    for (const s of multi) console.log(`  · 1인 다번호: ${s.code} ${s.name} / ${s.ownerName} (번호 ${s.phones.length}개, 1표)`);
    console.log(`  현재 DB: 점포 ${existing.length}개(활성 ${existing.filter((s) => s.active).length})`);
    console.log(`  유지·갱신 ${stores.filter((s) => byCode.has(s.code)).length} / 신규 ${stores.filter((s) => !byCode.has(s.code)).length} / 비활성화 ${toDeactivate.length} / 다른 점포에서 옮겨지는 번호 ${moved}`);
    console.log(`  → 적용 후 투표 가능 유권자 ${stores.length}명`);

    console.log('== 선거 일정 (KST)');
    if (elections.length > 1) console.log(`  주의: 선거가 ${elections.length}건 있습니다. 가장 최근 것만 갱신합니다`);
    const cur = elections[0];
    if (cur) console.log(`  현재: ${cur.title} / 투표 ${kst(cur.voteStartAt)} ~ ${kst(cur.voteEndAt)}`);
    else console.log('  현재: 없음 → 새로 만듭니다');
    console.log(`  적용: ${ELECTION.title} / 투표 ${kst(ELECTION.voteStartAt)} ~ ${kst(ELECTION.voteEndAt)}`);

    const others = cur ? await prisma.candidate.findMany({ where: { electionId: cur.id }, include: { store: { select: { code: true } } } }) : [];
    console.log('== 후보');
    console.log(`  ${o.candidateName} (${cand.code} ${cand.name}) → 승인, 기호 1, 단독 후보 찬반 투표`);
    const stray = others.filter((c) => c.store.code !== cand.code);
    if (stray.length) console.log(`  기존 다른 후보 ${stray.length}명 → 반려 처리(단독 후보 찬반 투표를 위해): ${stray.map((c) => c.name).join(', ')}`);

    console.log('== 관리자');
    console.log(`  현재 관리자 ${admins}명${o.admin ? ` / '${o.admin}' 계정 비밀번호를 설정합니다(없으면 생성)` : admins ? '' : ' → --admin <아이디> 로 만들어야 관리자 화면을 쓸 수 있습니다'}`);

    if (!o.apply) { console.log('\n(dry-run) 아무것도 바꾸지 않았습니다. 내용이 맞으면 같은 명령 끝에 --apply 를 붙여 실행하세요.'); return; }

    let passwordHash;
    if (o.admin) {
      const [p1, p2] = await askHidden([`'${o.admin}' 비밀번호(12자 이상): `, '한 번 더: ']);
      if (p1 !== p2) fail('비밀번호가 서로 다릅니다');
      if (p1.length < 12) fail('비밀번호는 12자 이상');
      passwordHash = await argon2.hash(p1);
    }

    // ---- 적용 (한 트랜잭션) ----
    await prisma.$transaction(async (tx) => {
      const election = cur
        ? await tx.election.update({ where: { id: cur.id }, data: ELECTION })
        : await tx.election.create({ data: ELECTION });

      await tx.store.updateMany({ where: { code: { notIn: [...csvCodes] } }, data: { active: false } });
      // 다른 점포에 붙어 있던 번호는 떼어 낸 뒤 새 점포에 붙인다
      await tx.storePhone.deleteMany({ where: { phone: { in: csvPhones.map(([p]) => p) } } });
      const idByCode = new Map();
      for (const s of stores) {
        const row = await tx.store.upsert({
          where: { code: s.code },
          update: { name: s.name, ownerName: s.ownerName, active: true },
          create: { code: s.code, name: s.name, ownerName: s.ownerName },
        });
        idByCode.set(s.code, row.id);
      }
      await tx.storePhone.createMany({ data: stores.flatMap((s) => s.phones.map((phone) => ({ storeId: idByCode.get(s.code), phone }))) });

      if (stray.length) await tx.candidate.updateMany({ where: { id: { in: stray.map((c) => c.id) } }, data: { status: 'REJECTED', number: null } });
      const storeId = idByCode.get(cand.code);
      await tx.candidate.upsert({
        where: { electionId_storeId: { electionId: election.id, storeId } },
        update: { name: o.candidateName, intro: o.candidateIntro, status: 'APPROVED', number: 1, phone: cand.phones[0] },
        create: { electionId: election.id, storeId, name: o.candidateName, intro: o.candidateIntro, status: 'APPROVED', number: 1, phone: cand.phones[0] },
      });

      if (passwordHash) await tx.admin.upsert({ where: { username: o.admin }, update: { passwordHash }, create: { username: o.admin, passwordHash } });

      await tx.auditLog.create({
        data: {
          actor: 'ops-init', action: 'OPS_INIT',
          detail: { voters: stores.length, phones: csvPhones.length, deactivated: toDeactivate.length, candidate: o.candidateName, admin: o.admin ?? null },
        },
      });
    });

    const active = await prisma.store.count({ where: { active: true } });
    console.log(`\n적용 완료. 투표 가능 유권자 ${active}명`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
