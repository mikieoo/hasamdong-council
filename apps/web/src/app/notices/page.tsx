"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

type Item = { id: string; title: string; createdAt: string };

export default function Notices() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Item[]>("/notices").then(setItems, (e) => setErr((e as Error).message));
  }, []);

  return (
    <main>
      <h1>공지사항</h1>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="card">
        {items === null && !err && <p className="muted">불러오는 중…</p>}
        {items?.length === 0 && <p className="muted">등록된 공지가 없습니다.</p>}
        {items?.map((n) => (
          <p key={n.id} className="row" style={{ justifyContent: "space-between", borderBottom: "1px solid var(--line)", padding: "8px 0", margin: 0 }}>
            <Link href={`/notices/${n.id}`}>{n.title}</Link>
            <span className="muted">{new Date(n.createdAt).toLocaleDateString("ko-KR")}</span>
          </p>
        ))}
      </div>
    </main>
  );
}
