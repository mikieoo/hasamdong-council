"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import OtpLogin from "@/components/OtpLogin";

type Step = "login" | "form" | "done";

export default function CandidateApply() {
  const [step, setStep] = useState<Step>("login");
  const [token, setToken] = useState("");
  const [store, setStore] = useState<{ name: string; ownerName: string } | null>(null);
  const [form, setForm] = useState({ name: "", intro: "", pledge: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onVerified(t: string) {
    setToken(t);
    const me = await api("/candidates/me", { token: t });
    setStore(me.store);
    setStep(me.candidate ? "done" : "form");
  }
  async function submit() {
    setBusy(true); setErr("");
    try { await api("/candidates", { body: form, token }); setStep("done"); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <main>
      <h1>후보자 등록</h1>
      <div className="card">
        {step === "login" && <OtpLogin onVerified={onVerified} />}
        {step === "form" && (<>
          <p className="muted">{store?.name} · {store?.ownerName} 점주님</p>
          <label>후보자 성함</label>
          <input value={form.name} maxLength={30} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <label>자기소개</label>
          <textarea rows={4} maxLength={1000} value={form.intro} onChange={(e) => setForm({ ...form, intro: e.target.value })} />
          <label>공약</label>
          <textarea rows={6} maxLength={3000} value={form.pledge} onChange={(e) => setForm({ ...form, pledge: e.target.value })} />
          <p><button disabled={busy || !form.name.trim()} onClick={submit}>등록 신청</button></p>
        </>)}
        {step === "done" && <p>후보 등록 신청이 접수되었습니다. 선거관리위원회 검토 후 최종 승인됩니다. (11/27 예정)</p>}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </main>
  );
}
