export function normalizePhone(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}
export const isKrMobile = (p: string) => /^01[016789]\d{7,8}$/.test(p);
