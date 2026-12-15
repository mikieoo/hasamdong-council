"use client";
import AdminNav from "@/components/AdminNav";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { loadAdminToken, saveAdminToken } from "@/lib/adminToken";

type Summary = { rows: number; stores: number; phones: number; newStores: number; updatedStores: number };
type RowError = { line: number; message: string };
type Preview = { ok: boolean; summary: Summary; errors: RowError[]; errorCount: number };
type Roster = { total: number; stores: { code: string; name: string; ownerName: string; active: boolean; phones: string[] }[] };

// 엑셀 CSV 는 CP949 인 경우가 많아 UTF-8 이 아니면 euc-kr 로 다시 읽는다
async function readCsv(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); }
  catch { return new TextDecoder("euc-kr").decode(buf); }
}

export default function RosterPage() {
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [roster, setRoster] = useState<Roster | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const loadRoster = useCallback(async (t: string) => {
    try { setRoster(await api<Roster>("/admin/roster", { token: t })); }
    catch (e) { setErr((e as Error).message); setToken(""); saveAdminToken(""); }
  }, []);

  // 브라우저 전용 저장소(sessionStorage)는 마운트 후에만 읽을 수 있다
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const t = loadAdminToken(); setToken(t); setReady(true); if (t) loadRoster(t); }, [loadRoster]);

  async function onFile(f?: File) {
    setPreview(null); setMsg(""); setErr("");
    if (!f) return;
    setFileName(f.name);
    setCsv(await readCsv(f));
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr(""); setMsg("");
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  const toggleActive = (s: Roster["stores"][number]) => {
    const next = !s.active;
    if (!window.confirm(`${s.name} (${s.ownerName}) 을(를) ${next ? "활성화" : "비활성화"}할까요?\n${next ? "인증·투표가 가능해집니다." : "인증·투표가 불가능해집니다."}`)) return;
    return run(async () => {
      await api(`/admin/roster/${encodeURIComponent(s.code)}/active`, { method: "PATCH", token, body: { active: next } });
      setMsg(`${s.name}: ${next ? "활성화" : "비활성화"}했습니다`);
      await loadRoster(token);
    });
  };

  const doPreview =() => run(async () => { setPreview(await api<Preview>("/admin/roster/preview", { token, body: { csv } })); });
  const doCommit = () => run(async () => {
    const r = await api<{ summary: Summary }>("/admin/roster/commit", { token, body: { csv } });
    setMsg(`가져오기 완료: 점포 ${r.summary.stores}개 (신규 ${r.summary.newStores}, 갱신 ${r.summary.updatedStores}), 휴대폰 ${r.summary.phones}개`);
    setPreview(null); setCsv(""); setFileName("");
    await loadRoster(token);
  });

  if (!ready) return <main />;
  if (!token) return <main><h1>유권자 명부</h1><p>먼저 <Link href="/admin">관리자 로그인</Link>을 해 주세요.</p></main>;

  return (
    <main style={{ maxWidth: 900 }}>
      <AdminNav />
      <h1>유권자 명부 가져오기</h1>
      <div className="card">
        <p className="muted">
          CSV 헤더: <b>점포코드, 점포명, 점주명, 휴대폰</b>. 한 점포에 휴대폰이 여러 개면 행을 반복하거나 휴대폰 칸에 &quot;/&quot;로 구분합니다.
          기존 점포는 갱신되고, 명부에 없는 점포는 삭제되지 않습니다. 오류가 하나라도 있으면 전체가 반영되지 않습니다.
        </p>
        <input type="file" accept=".csv,text/csv" onChange={(e) => onFile(e.target.files?.[0])} />
        <p className="row">
          <button disabled={busy || !csv} onClick={doPreview}>미리보기 (저장 안 됨)</button>
          {preview?.ok && <button disabled={busy} onClick={doCommit}>확정 가져오기</button>}
        </p>
        {fileName && <p className="muted">{fileName}</p>}
        {preview && (
          <div>
            <p>
              <span className="tag">{preview.ok ? "오류 없음" : `오류 ${preview.errorCount}건`}</span>{" "}
              행 {preview.summary.rows} · 점포 {preview.summary.stores} (신규 {preview.summary.newStores}, 갱신 {preview.summary.updatedStores}) · 휴대폰 {preview.summary.phones}
            </p>
            {preview.errors.length > 0 && (
              <table><thead><tr><th>줄</th><th>내용</th></tr></thead>
                <tbody>{preview.errors.map((e, i) => <tr key={i}><td>{e.line || "-"}</td><td>{e.message}</td></tr>)}</tbody></table>
            )}
          </div>
        )}
        {msg && <p role="status">{msg}</p>}
        {err && <p className="err" role="alert">{err}</p>}
      </div>

      <h2>현재 명부 {roster ? `(${roster.total}개 점포)` : ""}</h2>
      <div className="card" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>코드</th><th>점포</th><th>점주</th><th>휴대폰</th><th>상태</th><th>관리</th></tr></thead>
          <tbody>
            {roster?.stores.map((s) => (
              <tr key={s.code}>
                <td>{s.code}</td><td>{s.name}</td><td>{s.ownerName}</td><td>{s.phones.join(", ")}</td><td>{s.active ? "활성" : "비활성"}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <button className="ghost" style={{ padding: "4px 12px", fontSize: ".82rem", fontWeight: 600, borderRadius: 8 }}
                    disabled={busy || (!s.active && s.phones.length === 0)} onClick={() => toggleActive(s)}>{s.active ? "비활성화" : "활성화"}</button>
                </td>
              </tr>
            ))}
            {roster && roster.stores.length === 0 && <tr><td colSpan={6} className="muted">등록된 명부가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
