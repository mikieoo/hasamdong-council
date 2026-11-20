import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "하삼동커피 전국가맹점협의회",
  description: "가맹점주 협의회 임시 웹사이트",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
