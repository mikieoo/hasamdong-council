"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/AdminNav";
import { api } from "@/lib/api";
import { loadAdminToken } from "@/lib/adminToken";

type Result = {
  election: { title: string } | null; phase?: string; eligible?: number; voted?: number; turnout?: number; totalBallots?: number;
  mode?: "REFERENDUM" | "CHOICE";
  candidates?: { number: number | null; name: string; storeName: string; votes: number; percent: number }[];
  candidate?: { number: number | null; name: string; storeName: string };
  forVotes?: number; againstVotes?: number; forPercent?: number; againstPercent?: number;
};

function Bar({ label, votes, percent }: { label: React.ReactNode; votes: number; percent: number }) {
  return (
    <div style={{ margin: "14px 0" }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span>{label}</span>
        <strong>{votes}표 ({percent}%)</strong>
      </div>
      <div style={{ height: 10, background: "var(--line)", borderRadius: 99 }}>
        <div style={{ width: `${percent}%`, height: "100%", background: "var(--brand)", borderRadius: 99 }} />
      </div>
    </div>
  );
}
const PHASE: Record<string, string> = { BEFORE: "등록 전", CANDIDATE: "후보 등록", REVIEW: "검토", VOTE: "투표 중", CLOSED: "종료" };

export default function Results() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<Result | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async (t: string) => {
    try { setData(await api<Result>("/admin/results", { token: t })); setErr(""); }
    catch (e) { setErr((e as Error).message); }
  }, []);

  // sessionStorage 는 마운트 후에만 읽을 수 있다. 10초마다 갱신한다 (조회할 때마다 열람 이력이 남는다).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setToken(loadAdminToken()); }, []);
  useEffect(() => {
    if (!token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() 는 비동기 API 호출 후 상태를 갱신한다
    load(token);
    const id = setInterval(() => load(token), 10_000);
    return () => clearInterval(id);
  }, [token, load]);

  if (!token) return <main><p>관리자 로그인이 필요합니다. <Link href="/admin">로그인하기</Link></p></main>;

  return (
    <main style={{ maxWidth: 900 }}>
      <h1>선거 집계</h1>
      <AdminNav />
      {err && <p className="err" role="alert">{err}</p>}
      {data?.election && (<>
        <div className="card">
          <h2>{data.election.title} <span className="tag">{PHASE[data.phase ?? ""] ?? data.phase}</span></h2>
          <div className="row" style={{ gap: 32 }}>
            <div><div className="muted">투표율</div><strong style={{ fontSize: "1.6rem" }}>{data.turnout}%</strong></div>
            <div><div className="muted">투표 완료 점포</div><strong style={{ fontSize: "1.6rem" }}>{data.voted}</strong> / {data.eligible}</div>
          </div>
        </div>
        <div className="card">
          <h2>득표 현황 <span className="muted">(관리자 전용 · 열람 기록됨)</span></h2>
          {data.mode === "REFERENDUM" && data.candidate && (<>
            <p>단독 후보 찬반 투표 · <strong>{data.candidate.name}</strong> <span className="muted">({data.candidate.storeName})</span></p>
            <Bar label="찬성" votes={data.forVotes ?? 0} percent={data.forPercent ?? 0} />
            <Bar label="반대" votes={data.againstVotes ?? 0} percent={data.againstPercent ?? 0} />
          </>)}
          {data.mode !== "REFERENDUM" && data.candidates?.map((c) => (
            <Bar key={c.number ?? c.name} label={<>기호 {c.number}번 {c.name} <span className="muted">({c.storeName})</span></>} votes={c.votes} percent={c.percent} />
          ))}
          {data.mode !== "REFERENDUM" && data.candidates?.length === 0 && <p className="muted">승인된 후보가 없습니다.</p>}
        </div>
      </>)}
      {data && !data.election && <p>등록된 선거가 없습니다.</p>}
    </main>
  );
}
