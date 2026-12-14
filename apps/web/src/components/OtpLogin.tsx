"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { formatPhone } from "@/lib/phone";

// SMS 본인인증 (번호 입력 → 인증번호 확인). 성공하면 세션 토큰을 부모에게 전달한다.
export default function OtpLogin({ onVerified }: { onVerified: (token: string) => void | Promise<void> }) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState(""); // 로컬 개발 모드에서만 서버가 돌려준다

  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  const sendCode = () => run(async () => {
    const r = await api<{ devCode?: string }>("/auth/otp/request", { body: { phone } });
    setDevCode(r.devCode ?? ""); setStep("code");
  });
  const verify = () => run(async () => {
    const { token } = await api<{ token: string }>("/auth/otp/verify", { body: { phone, code } });
    await onVerified(token);
  });

  return (
    <>
      {step === "phone" && (<>
        <label>휴대폰 번호 (협의회 명부에 등록된 번호)</label>
        <input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="010-0000-0000" inputMode="tel" />
        <p><button disabled={busy || !phone} onClick={sendCode}>인증번호 받기</button></p>
      </>)}
      {step === "code" && (<>
        {devCode && <p className="muted">[개발 모드] 인증번호: <strong>{devCode}</strong></p>}
        <label>인증번호 6자리</label>
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} />
        <div className="row" style={{ marginTop: 12 }}>
          <button disabled={busy || code.length !== 6} onClick={verify}>확인</button>
          <button className="ghost" disabled={busy} onClick={sendCode}>재발송</button>
        </div>
      </>)}
      {err && <p className="err" role="alert">{err}</p>}
    </>
  );
}
