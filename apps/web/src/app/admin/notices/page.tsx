"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { loadAdminToken } from "@/lib/adminToken";

type Item = { id: string; title: string; createdAt: string };
const EMPTY = { title: "", body: "" };

export default function AdminNotices() {
  const [token, setToken] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setItems(await api<Item[]>("/notices")); } catch (e) { setErr((e as Error).message); }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage 는 마운트 후에만 읽을 수 있다
  useEffect(() => { setToken(loadAdminToken()); }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() 는 비동기 API 호출 후 상태를 갱신한다
    load();
  }, [load]);

  async function edit(id: string) {
    try {
      const n = await api<{ title: string; body: string }>(`/notices/${id}`);
      setForm({ title: n.title, body: n.body }); setEditing(id); setErr("");
    } catch (e) { setErr((e as Error).message); }
  }
  async function save() {
    setBusy(true); setErr("");
    try {
      if (editing) await api(`/admin/notices/${editing}`, { method: "PATCH", token, body: form });
      else await api("/admin/notices", { token, body: form });
      setForm(EMPTY); setEditing(null); await load();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }
  async function remove(id: string, title: string) {
    if (!confirm(`"${title}" 공지를 삭제할까요?`)) return;
    try { await api(`/admin/notices/${id}`, { method: "DELETE", token }); await load(); }
    catch (e) { setErr((e as Error).message); }
  }

  if (!token) return <main><p>관리자 로그인이 필요합니다. <Link href="/admin">로그인하기</Link></p></main>;

  return (
    <main style={{ maxWidth: 900 }}>
      <h1>공지사항 관리</h1>
      <p><Link href="/admin">← 관리자 홈</Link></p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="card">
        <h2>{editing ? "공지 수정" : "새 공지 작성"}</h2>
        <label>제목</label>
        <input value={form.title} maxLength={100} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <label>내용</label>
        <textarea rows={8} maxLength={10000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        <div className="row" style={{ marginTop: 12 }}>
          <button disabled={busy || !form.title.trim() || !form.body.trim()} onClick={save}>{editing ? "수정 저장" : "등록"}</button>
          {editing && <button className="ghost" onClick={() => { setEditing(null); setForm(EMPTY); }}>취소</button>}
        </div>
      </div>
      <div className="card">
        {items.length === 0 && <p className="muted">등록된 공지가 없습니다.</p>}
        {items.map((n) => (
          <div key={n.id} className="row" style={{ justifyContent: "space-between", borderBottom: "1px solid var(--line)", padding: "8px 0" }}>
            <span>{n.title} <span className="muted">{new Date(n.createdAt).toLocaleDateString("ko-KR")}</span></span>
            <span className="row"><button className="ghost" onClick={() => edit(n.id)}>수정</button><button className="ghost" onClick={() => remove(n.id, n.title)}>삭제</button></span>
          </div>
        ))}
      </div>
    </main>
  );
}
