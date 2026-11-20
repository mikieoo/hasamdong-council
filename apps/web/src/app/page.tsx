import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>하삼동커피 전국가맹점협의회</h1>
      <p className="muted">공정하고 투명한 협의회 · 가맹점주의 권익과 상생을 위한 첫걸음</p>
      <div className="card">
        <h2>🗳 후보자 등록</h2>
        <p>휴대전화 SMS 인증 후 후보자로 신청합니다.</p>
        <Link href="/candidate"><button>후보 등록하기</button></Link>
      </div>
      <div className="card">
        <h2>🗳 온라인 투표</h2>
        <p>휴대전화 SMS 인증 후 투표합니다. (12/15 08:00 ~ 12/16 16:00)</p>
        <Link href="/vote"><button>투표하기</button></Link>
      </div>
      <div className="card">
        <h2>📝 가입문의 신청</h2>
        <p>사업자 정보 입력 및 월회비 안내 동의</p>
        <Link href="/join"><button>신청서 작성</button></Link>
      </div>
      <div className="card">
        <h2>📢 공지사항</h2>
        <p>협의회 공지, 안내문, 선거 일정</p>
        <Link href="/notices"><button>공지 보기</button></Link>
      </div>
    </main>
  );
}
