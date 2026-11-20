import { isKrMobile, normalizePhone } from '../common/phone';

export interface RosterStore { code: string; name: string; ownerName: string; phones: string[] }
export interface RowError { line: number; message: string }

const HEADERS: Record<string, 'code' | 'name' | 'owner' | 'phone'> = {
  점포코드: 'code', 코드: 'code', code: 'code',
  점포명: 'name', 점포: 'name', 상호: 'name', 가맹점명: 'name', name: 'name',
  점주명: 'owner', 점주: 'owner', 대표자: 'owner', owner: 'owner',
  휴대폰: 'phone', 휴대전화: 'phone', 연락처: 'phone', 전화번호: 'phone', phone: 'phone',
};

// RFC4180 수준의 CSV 파서 (따옴표, 줄바꿈, BOM 처리)
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function parseRoster(text: string): { stores: RosterStore[]; errors: RowError[]; rowCount: number } {
  const errors: RowError[] = [];
  const rows = parseCsv(text).map((r, i) => ({ r, line: i + 1 })).filter(({ r }) => r.some((c) => c.trim() !== ''));
  if (rows.length === 0) return { stores: [], errors: [{ line: 0, message: '내용이 비어 있습니다' }], rowCount: 0 };

  const idx: Partial<Record<'code' | 'name' | 'owner' | 'phone', number>> = {};
  rows[0].r.forEach((h, i) => { const k = HEADERS[h.trim().toLowerCase()] ?? HEADERS[h.trim()]; if (k && idx[k] === undefined) idx[k] = i; });
  for (const [k, label] of [['code', '점포코드'], ['name', '점포명'], ['owner', '점주명'], ['phone', '휴대폰']] as const)
    if (idx[k] === undefined) errors.push({ line: rows[0].line, message: `헤더에 '${label}' 열이 없습니다` });
  if (errors.length) return { stores: [], errors, rowCount: 0 };

  const map = new Map<string, RosterStore>();
  const phoneOwner = new Map<string, string>();
  const body = rows.slice(1);
  for (const { r, line } of body) {
    const code = (r[idx.code!] ?? '').trim();
    const name = (r[idx.name!] ?? '').trim();
    const owner = (r[idx.owner!] ?? '').trim();
    const rawPhones = (r[idx.phone!] ?? '').split(/[\/;|\n,]+/).map((p) => p.trim()).filter(Boolean);
    if (!code) { errors.push({ line, message: '점포코드가 비어 있습니다' }); continue; }
    if (code.length > 40) { errors.push({ line, message: '점포코드가 너무 깁니다' }); continue; }
    if (!name) { errors.push({ line, message: `점포명이 비어 있습니다 (${code})` }); continue; }
    if (!owner) { errors.push({ line, message: `점주명이 비어 있습니다 (${code})` }); continue; }
    if (rawPhones.length === 0) { errors.push({ line, message: `휴대폰이 비어 있습니다 (${code})` }); continue; }

    let s = map.get(code);
    if (!s) { s = { code, name, ownerName: owner, phones: [] }; map.set(code, s); }
    else if (s.name !== name || s.ownerName !== owner) { errors.push({ line, message: `같은 점포코드(${code})에 점포명/점주명이 서로 다릅니다` }); continue; }

    for (const raw of rawPhones) {
      const p = normalizePhone(raw);
      if (!isKrMobile(p)) { errors.push({ line, message: `휴대폰 형식 오류 (${code}): ${raw.slice(0, 20)}` }); continue; }
      const prev = phoneOwner.get(p);
      if (prev && prev !== code) { errors.push({ line, message: `휴대폰이 다른 점포(${prev})와 중복됩니다 (${code})` }); continue; }
      if (!s.phones.includes(p)) s.phones.push(p);
      phoneOwner.set(p, code);
    }
  }
  return { stores: [...map.values()].filter((s) => s.phones.length > 0), errors, rowCount: body.length };
}
