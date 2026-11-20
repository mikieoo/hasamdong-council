"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { loadAdminToken } from "@/lib/adminToken";

type Status = "RECEIVED" | "CONTACTED" | "APPROVED" | "REJECTED";
type Row = { id: string; storeName: string; ownerName: string; phone: string; agreed: boolean; status: Status; createdAt: string };
const LABEL: Record<Status, string> = { RECEIVED: "접수", CONTACTED: "연락함", APPROVED: "가입 승인", REJECTED: "반려" };

export default function AdminInquiries() {
  const [token, setToken] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async (t: string) => {
    try { setRows(await api<Row[]>("/admin/inquiries", { token: t })); setErr(""); }
    catch (e) { setErr((e as Error).message); }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage 는 마운트 후에만 읽을 수 있다
  useEffect(() => { setToken(loadAdminToken()); }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() 는 비동기 API 호출 후 상태를 갱신한다
    if (token) load(token);
  }, [token, load]);

  async function setStatus(id: string, status: Status) {
    try { await api(`/admin/inquiries/${id}`, { method: "PATCH", token, body: { status } }); await load(token); }
    catch (e) { setErr((e as Error).message); }
  }

  if (!token) return <main><p>관리자 로그인이 필요합니다. <Link href="/admin">로그인하기</Link></p></main>;

  return (
    <main style={{ maxWidth: 1000 }}>
      <h1>가입문의 ({rows.length})</h1>
      <p><Link href="/admin">← 관리자 홈</Link></p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="card" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>접수일</th><th>가맹점</th><th>점주</th><th>연락처</th><th>상태</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.createdAt).toLocaleDateString("ko-KR")}</td>
                <td>{r.storeName}</td><td>{r.ownerName}</td><td>{r.phone}</td>
                <td>
                  <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value as Status)} aria-label="상태">
                    {(Object.keys(LABEL) as Status[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="muted">접수된 문의가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
