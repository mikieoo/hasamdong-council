import Link from "next/link";
import VotePeriod from "@/components/VotePeriod";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <h1>하삼동커피 전국 가맹점주 협의회</h1>
        <p>공정하고 투명한 협의회 · 가맹점주의 권익과 상생을 위한 첫걸음</p>
      </section>

      <div className="card">
        <div className="eyebrow">차기 회장 선거</div>
        <h2>온라인 찬반 투표</h2>
        <p>휴대전화 SMS 인증 후 단독 후보에 대한 찬반 투표를 합니다. 가맹점주 1인당 1표입니다.</p>
        <VotePeriod />
        <Link href="/vote"><button>투표하기</button></Link>
      </div>
    </main>
  );
}
