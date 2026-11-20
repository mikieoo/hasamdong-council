"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";

type Notice = { id: string; title: string; body: string; createdAt: string };

function NoticeDetail() {
  const { id } = useParams<{ id: string }>();
  const [n, setN] = useState<Notice | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Notice>(`/notices/${id}`).then(setN, (e) => setErr((e as Error).message));
  }, [id]);

  return (
    <main>
      <p><Link href="/notices">← 공지사항</Link></p>
      {err && <p className="err" role="alert">{err}</p>}
      {n && (
        <div className="card">
          <h1 style={{ marginTop: 0 }}>{n.title}</h1>
          <p className="muted">{new Date(n.createdAt).toLocaleString("ko-KR")}</p>
          {/* 본문은 HTML 이 아니라 텍스트로만 렌더링한다 (XSS 방지) */}
          <div style={{ whiteSpace: "pre-wrap" }}>{n.body}</div>
        </div>
      )}
    </main>
  );
}

export default function Page() {
  return <Suspense fallback={<main><p className="muted">불러오는 중…</p></main>}><NoticeDetail /></Suspense>;
}
