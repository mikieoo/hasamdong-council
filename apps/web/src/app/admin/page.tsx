"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { loadAdminToken, saveAdminToken } from "@/lib/adminToken";

type Cand = { id: string; name: string; phone: string; intro: string; pledge: string; status: "PENDING" | "APPROVED" | "REJECTED"; number: number | null; createdAt: string; store: { code: string; name: string; ownerName: string } };
const LABEL = { PENDING: "대기", APPROVED: "승인", REJECTED: "반려" } as const;

export default function Admin() {
  const [token, setToken] = useState("");
  const [login, setLogin] = useState({ username: "", password: "" });
  const [rows, setRows] = useState<Cand[]>([]);
  const [nums, setNums] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  const load = useCallback(async (t: string) => {
    try { setRows(await api<Cand[]>("/admin/candidates", { token: t })); setErr(""); }
    catch (e) { setErr((e as Error).message); setToken(""); }
  }, []);

  // 브라우저 전용 저장소(sessionStorage)는 마운트 후에만 읽을 수 있다
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const t = loadAdminToken(); if (t) setToken(t); }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load() 는 비동기 API 호출 후 상태를 갱신한다
  useEffect(() => { saveAdminToken(token); if (token) load(token); }, [token, load]);

  async function doLogin() {
    try { const { token } = await api<{ token: string }>("/admin/login", { body: login }); setToken(token); setErr(""); }
    catch (e) { setErr((e as Error).message); }
  }
  async function review(id: string, status: Cand["status"]) {
    try {
      await api(`/admin/candidates/${id}`, { method: "PATCH", token, body: { status, number: nums[id] ? Number(nums[id]) : null } });
      await load(token);
    } catch (e) { setErr((e as Error).message); }
  }

  if (!token) return (
    <main><h1>관리자 로그인</h1>
      <div className="card">
        <label>아이디</label><input value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} />
        <label>비밀번호</label><input type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} onKeyDown={(e) => e.key === "Enter" && doLogin()} />
        <p><button onClick={doLogin}>로그인</button></p>
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </main>
  );

  return (
    <main style={{ maxWidth: 1000 }}>
      <h1>후보 접수 목록 ({rows.length})</h1>
      <p><Link href="/admin/roster">유권자 명부 관리 →</Link> · <Link href="/admin/results">선거 집계 →</Link> · <Link href="/admin/inquiries">가입문의 →</Link> · <Link href="/admin/notices">공지사항 →</Link></p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="card" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>점포</th><th>후보</th><th>연락처</th><th>소개·공약</th><th>상태</th><th>기호</th><th></th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.store.name}<br /><span className="muted">{c.store.code} · {c.store.ownerName}</span></td>
                <td>{c.name}</td><td>{c.phone}</td>
                <td><details><summary>보기</summary><p>{c.intro}</p><p>{c.pledge}</p></details></td>
                <td><span className="tag">{LABEL[c.status]}</span></td>
                <td><input style={{ width: 64 }} inputMode="numeric" defaultValue={c.number ?? ""} onChange={(e) => setNums({ ...nums, [c.id]: e.target.value })} aria-label="기호" /></td>
                <td><div className="row"><button onClick={() => review(c.id, "APPROVED")}>승인</button><button className="ghost" onClick={() => review(c.id, "REJECTED")}>반려</button></div></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="muted">접수된 후보가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
