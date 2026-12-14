import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "하삼동커피 전국 가맹점주 협의회",
  description: "가맹점주 협의회 임시 웹사이트",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="site-header">
          <div className="site-header-inner">
            <Link href="/" className="brand"><span className="brand-mark">협</span>하삼동커피 전국 가맹점주 협의회</Link>
            <nav className="site-nav" aria-label="주요 메뉴">
              <Link href="/vote">투표</Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <div className="site-footer-inner">
            <p>하삼동커피 전국 가맹점주 협의회</p>
            <p>가맹점주의 권익과 상생을 위한 협의회 임시 웹사이트입니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
