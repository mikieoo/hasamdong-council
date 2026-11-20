// 탭을 닫으면 사라지는 sessionStorage 에만 보관 (접근 불가 환경에서도 동작해야 함)
const KEY = "council_admin_token";
export function loadAdminToken(): string {
  try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
export function saveAdminToken(t: string) {
  try {
    if (t) sessionStorage.setItem(KEY, t);
    else sessionStorage.removeItem(KEY);
  } catch { /* ignore */ }
}
