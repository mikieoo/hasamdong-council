import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../common/prisma.service';
import { parseRoster, RowError } from './roster.parser';

@Injectable()
export class RosterService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  // DB 상태와 대조해 신규/갱신 건수와 DB 충돌(다른 점포에 이미 등록된 번호)을 계산한다
  private async plan(csv: string) {
    const { stores, errors, rowCount } = parseRoster(csv);
    const errs: RowError[] = [...errors];
    const existing = await this.prisma.store.findMany({ where: { code: { in: stores.map((s) => s.code) } }, select: { code: true, id: true } });
    const byCode = new Map(existing.map((e) => [e.code, e.id]));
    const dbPhones = await this.prisma.storePhone.findMany({ where: { phone: { in: stores.flatMap((s) => s.phones) } }, include: { store: { select: { code: true } } } });
    for (const sp of dbPhones) {
      const target = stores.find((s) => s.phones.includes(sp.phone))!;
      if (sp.store.code !== target.code) errs.push({ line: 0, message: `이미 다른 점포(${sp.store.code})에 등록된 번호입니다 (${target.code})` });
    }
    return {
      stores, errors: errs,
      summary: {
        rows: rowCount, stores: stores.length, phones: stores.reduce((n, s) => n + s.phones.length, 0),
        newStores: stores.filter((s) => !byCode.has(s.code)).length,
        updatedStores: stores.filter((s) => byCode.has(s.code)).length,
      },
    };
  }

  // 미리보기(dry-run): DB를 변경하지 않는다
  async preview(csv: string) {
    const p = await this.plan(csv);
    return { ok: p.errors.length === 0, summary: p.summary, errors: p.errors.slice(0, 200), errorCount: p.errors.length };
  }

  // 확정: 오류가 하나라도 있으면 전체 거부(부분 반영 없음). 기존 점포는 갱신, 명부에 없는 점포는 건드리지 않는다.
  async commit(actor: string, csv: string) {
    const p = await this.plan(csv);
    if (p.errors.length) throw new BadRequestException({ message: '오류가 있어 가져오기를 중단했습니다', errors: p.errors.slice(0, 200), errorCount: p.errors.length });
    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      for (const s of p.stores) {
        const store = await tx.store.upsert({
          where: { code: s.code },
          update: { name: s.name, ownerName: s.ownerName, active: true },
          create: { code: s.code, name: s.name, ownerName: s.ownerName },
        });
        await tx.storePhone.createMany({ data: s.phones.map((phone) => ({ storeId: store.id, phone })), skipDuplicates: true });
      }
      await this.audit.record(actor, 'ROSTER_IMPORT', p.summary, tx); // 번호 등 개인정보는 로그에 남기지 않음
    });
    return { ok: true, summary: p.summary };
  }

  // 점포 활성/비활성 전환. 비활성 점포는 인증·투표가 불가능하다. 번호가 없는 점포는 활성화할 수 없다.
  async setActive(actor: string, code: string, active: boolean) {
    const store = await this.prisma.store.findUnique({ where: { code }, include: { _count: { select: { phones: true } } } });
    if (!store) throw new NotFoundException('점포를 찾을 수 없습니다');
    if (active && store._count.phones === 0) throw new BadRequestException('등록된 휴대폰이 없어 활성화할 수 없습니다. CSV로 번호를 먼저 등록해 주세요');
    if (store.active === active) return { ok: true, code, active };
    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.store.update({ where: { code }, data: { active } });
      await this.audit.record(actor, active ? 'STORE_ACTIVATE' : 'STORE_DEACTIVATE', { code }, tx);
    });
    return { ok: true, code, active };
  }

  // 현황: 휴대폰은 뒤 4자리만 노출
  async list() {
    const rows = await this.prisma.store.findMany({ orderBy: { code: 'asc' }, include: { phones: true } });
    return {
      total: rows.length,
      stores: rows.map((s) => ({ code: s.code, name: s.name, ownerName: s.ownerName, active: s.active, phones: s.phones.map((p) => `***-****-${p.phone.slice(-4)}`) })),
    };
  }
}
