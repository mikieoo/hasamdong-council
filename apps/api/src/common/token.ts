import { createHmac, timingSafeEqual } from 'crypto';

// 짧은 수명의 서명 토큰 (JWT 없이 HMAC만 사용)
function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET (16자 이상) 이 필요합니다');
  return s;
}
const sign = (body: string) => createHmac('sha256', secret()).update(body).digest('base64url');

export function issueToken(payload: Record<string, unknown>, ttlSec: number): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlSec * 1000 })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifyToken<T = Record<string, any>>(token?: string): T | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url').toString());
  return data.exp > Date.now() ? (data as T) : null;
}

export const bearer = (h?: string) => (h?.startsWith('Bearer ') ? h.slice(7) : undefined);
