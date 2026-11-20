const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 호출부에서 필요 시 제네릭으로 좁힌다
export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join(', ') : data.message ?? '요청에 실패했습니다');
  return data as T;
}
