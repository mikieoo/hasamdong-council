"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Info = { election: { voteStartAt: string; voteEndAt: string } | null; phase?: string };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });

const STATUS: Record<string, string> = { BEFORE: "투표 시작 전", CANDIDATE: "투표 시작 전", REVIEW: "투표 시작 전", VOTE: "투표 진행 중", CLOSED: "투표 마감" };

// 투표 기간은 서버의 선거 일정에서 읽는다 (DB 가 유일한 기준)
export default function VotePeriod() {
  const [info, setInfo] = useState<Info | null>(null);
  useEffect(() => { api<Info>("/election").then(setInfo, () => setInfo(null)); }, []);
  const e = info?.election;
  if (!e) return null;
  return (
    <p className="muted">
      투표 기간: {fmt(e.voteStartAt)} ~ {fmt(e.voteEndAt)}
      {info?.phase && <> · <strong>{STATUS[info.phase] ?? ""}</strong></>}
    </p>
  );
}
