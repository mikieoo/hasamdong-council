"use client";
import { useState } from "react";
import { api } from "@/lib/api";

export default function Join() {
  const [form, setForm] = useState({ storeName: "", ownerName: "", phone: "", agreed: false });
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setErr("");
    try { await api("/inquiries", { body: form }); setDone(true); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  if (done) return (
    <main><h1>가입문의 신청</h1>
      <div className="card"><p>가입문의가 접수되었습니다. 관리자 검토 후 입력하신 연락처로 안내드립니다.</p></div>
    </main>
  );

  return (
    <main>
      <h1>가입문의 신청</h1>
      <div className="card">
        <label>가맹점명 (사업자 상호)</label>
        <input value={form.storeName} maxLength={50} placeholder="하삼동커피 OO점" onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
        <label>가맹점주명</label>
        <input value={form.ownerName} maxLength={30} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
        <label>대표 연락처</label>
        <input value={form.phone} inputMode="tel" placeholder="010-0000-0000" onChange={(e) => setForm({ ...form, phone: e.target.value })} />

        <div className="card" style={{ background: "var(--bg)" }}>
          <strong>월회비 안내</strong>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            협의회 운영 및 법률 자문 지원을 위해 월 10,000원의 회비가 발생하며, 가입 승인 후 안내 계좌로 납부됩니다.
            수집한 정보(가맹점명, 점주명, 연락처)는 가입 안내 목적으로만 사용합니다.
          </p>
        </div>
        <label style={{ fontWeight: 400, display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" style={{ width: "auto" }} checked={form.agreed} onChange={(e) => setForm({ ...form, agreed: e.target.checked })} />
          월회비 안내 내용을 확인했으며, 개인정보 수집 및 가입 신청에 동의합니다. (필수)
        </label>
        <p><button disabled={busy || !form.storeName.trim() || !form.ownerName.trim() || !form.phone.trim() || !form.agreed} onClick={submit}>가입신청서 제출</button></p>
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </main>
  );
}
