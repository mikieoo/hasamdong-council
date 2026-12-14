"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import OtpLogin from "@/components/OtpLogin";

type Cand = { id: string; number: number | null; name: string; intro: string; pledge: string; photo: string | null; storeName: string };
type Sheet = { title: string; voteEndAt: string; mode: "REFERENDUM" | "CHOICE"; store: { name: string; ownerName: string } | null; hasVoted: boolean; candidates: Cand[] };
type Choice = "FOR" | "AGAINST";
type Step = "login" | "select" | "confirm" | "done";
const CHOICE_LABEL: Record<Choice, string> = { FOR: "찬성", AGAINST: "반대" };

type ElectionInfo = { election: { voteStartAt: string; voteEndAt: string } | null; now: string };
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });

// 투표 기간을 서버 시각 기준으로 판단한다(사용자 기기 시계가 틀려도 맞게). 30초마다 다시 계산해
// 08:00 직전에 화면을 열어 둔 사람도 시작 시각이 되면 인증 화면으로 넘어간다.
function useVoteWindow() {
  const [info, setInfo] = useState<ElectionInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0); // 서버 기준 현재 시각(ms)
  useEffect(() => {
    let offset = 0;
    let id: ReturnType<typeof setInterval> | undefined;
    const started = Date.now();
    api<ElectionInfo>("/election").then(
      (r) => {
        offset = new Date(r.now).getTime() - (started + Date.now()) / 2;
        setInfo(r); setNow(Date.now() + offset);
        id = setInterval(() => setNow(Date.now() + offset), 30_000);
      },
      () => setFailed(true),
    );
    return () => clearInterval(id);
  }, []);
  if (failed) return { status: "unknown" as const }; // 확인 실패 시에는 서버가 최종 판단한다
  if (!info) return { status: "loading" as const };
  const e = info.election;
  if (!e) return { status: "none" as const };
  const start = new Date(e.voteStartAt).getTime(), end = new Date(e.voteEndAt).getTime();
  const status = now < start ? ("before" as const) : now > end ? ("closed" as const) : ("open" as const);
  return { status, start: e.voteStartAt, end: e.voteEndAt };
}

function CandidateInfo({ c }: { c: Cand }) {
  return (
    <div className="card" style={{ background: "var(--bg)" }}>
      {c.photo && (
        // eslint-disable-next-line @next/next/no-img-element -- DB 에 저장된 data URL 이라 next/image 최적화 대상이 아니다
        <img src={c.photo} alt={`${c.name} 후보 사진`} style={{ display: "block", width: 160, maxWidth: "45%", aspectRatio: "3 / 4", objectFit: "cover", borderRadius: 8, margin: "0 auto 12px", border: "1px solid var(--line)" }} />
      )}
      <h2 style={{ marginTop: 0, textAlign: c.photo ? "center" : undefined }}>{c.number ? `기호 ${c.number}번 · ` : ""}{c.name}</h2>
      <p className="muted" style={{ marginTop: -8, textAlign: c.photo ? "center" : undefined }}>{c.storeName}</p>
      {/* 출마 인사·공약은 길어서 접어 두고, 누르면 전문을 보여준다 */}
      {c.intro && (
        <details style={{ marginTop: 12 }}>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>출마 인사 보기</summary>
          <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{c.intro}</p>
        </details>
      )}
      {c.pledge && (
        <details style={{ marginTop: 12 }}>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>공약 보기</summary>
          <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{c.pledge}</p>
        </details>
      )}
    </div>
  );
}

export default function Vote() {
  const [step, setStep] = useState<Step>("login");
  const [token, setToken] = useState("");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [picked, setPicked] = useState<Cand | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const referendum = sheet?.mode === "REFERENDUM";
  const win = useVoteWindow();

  // 인증 성공 → 투표용지 조회. 투표 기간이 아니면 서버가 거부하고 OtpLogin 이 메시지를 보여준다.
  async function onVerified(t: string) {
    const s = await api<Sheet>("/vote/ballot", { token: t });
    setToken(t); setSheet(s);
    if (s.mode === "REFERENDUM") setPicked(s.candidates[0]);
    setStep(s.hasVoted ? "done" : "select");
  }
  async function submit() {
    if (!picked || (referendum && !choice)) return;
    setBusy(true); setErr("");
    try {
      await api("/vote", { body: { candidateId: picked.id, ...(referendum ? { choice } : {}) }, token });
      setToken(""); setStep("done");
    } catch (e) { setErr((e as Error).message); setStep("select"); }
    finally { setBusy(false); }
  }

  return (
    <main>
      <h1>{sheet?.title ?? "온라인 투표"}</h1>
      <div className="card">
        {step === "login" && win.status === "loading" && <p className="muted">투표 기간을 확인하는 중…</p>}
        {step === "login" && (win.status === "before" || win.status === "closed" || win.status === "none") && (<>
          <p><strong>{win.status === "closed" ? "투표가 마감되었습니다." : "투표 기간이 아닙니다."}</strong></p>
          {"start" in win && win.start && win.end
            ? <p className="muted">투표 기간: {fmt(win.start)} ~ {fmt(win.end)}</p>
            : <p className="muted">선거 일정이 아직 등록되지 않았습니다.</p>}
        </>)}
        {step === "login" && (win.status === "open" || win.status === "unknown") && (<>
          <p className="muted">휴대전화 SMS 인증 후 투표합니다. 가맹점주 1인당 1표입니다.</p>
          <OtpLogin onVerified={onVerified} />
        </>)}

        {step === "select" && sheet && (<>
          <p className="muted">{sheet.store?.name} · {sheet.store?.ownerName} 점주님 · 한 번 투표하면 변경할 수 없습니다.</p>
          {sheet.candidates.length === 0 && <p>투표할 후보가 없습니다.</p>}

          {referendum && picked && (<>
            <p>단독 후보에 대한 <strong>찬반 투표</strong>입니다.</p>
            <CandidateInfo c={picked} />
            <div className="row" role="radiogroup" aria-label="찬반 선택">
              {(["FOR", "AGAINST"] as Choice[]).map((k) => (
                <label key={k} className="card" style={{ flex: 1, margin: 0, cursor: "pointer", textAlign: "center", borderColor: choice === k ? "var(--brand)" : undefined, borderWidth: choice === k ? 2 : 1 }}>
                  <input type="radio" name="choice" style={{ width: "auto", marginRight: 8 }} checked={choice === k} onChange={() => setChoice(k)} />
                  <strong style={{ fontSize: "1.2rem" }}>{CHOICE_LABEL[k]}</strong>
                </label>
              ))}
            </div>
            <p><button disabled={!choice} onClick={() => setStep("confirm")}>다음</button></p>
          </>)}

          {!referendum && (<>
            {sheet.candidates.map((c) => (
              <label key={c.id} className="card" style={{ display: "block", cursor: "pointer", borderColor: picked?.id === c.id ? "var(--brand)" : undefined }}>
                <input type="radio" name="cand" style={{ width: "auto", marginRight: 8 }} checked={picked?.id === c.id} onChange={() => setPicked(c)} />
                <strong>기호 {c.number}번 · {c.name}</strong> <span className="muted">({c.storeName})</span>
                {(c.intro || c.pledge) && <details onClick={(e) => e.stopPropagation()}><summary className="muted">소개·공약 보기</summary><p>{c.intro}</p><p>{c.pledge}</p></details>}
              </label>
            ))}
            <p><button disabled={!picked} onClick={() => setStep("confirm")}>다음</button></p>
          </>)}
        </>)}

        {step === "confirm" && picked && (<>
          {referendum && choice
            ? <p><strong>{picked.name}</strong> 후보에 대해 <strong>{CHOICE_LABEL[choice]}</strong>합니다.</p>
            : <p><strong>기호 {picked.number}번 {picked.name}</strong> 후보에게 투표합니다.</p>}
          <p className="muted">제출 후에는 수정하거나 취소할 수 없습니다.</p>
          <div className="row">
            <button disabled={busy} onClick={submit}>투표 제출</button>
            <button className="ghost" disabled={busy} onClick={() => setStep("select")}>다시 선택</button>
          </div>
        </>)}

        {step === "done" && <p>{sheet?.hasVoted ? "이미 투표를 완료하셨습니다." : "투표가 완료되었습니다. 참여해 주셔서 감사합니다."}</p>}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </main>
  );
}
