import { type ReactNode } from "react";
import { NOTICE_ITEMS } from "./HomeView";

type NoticeViewProps = {
  themeAction?: ReactNode;
  onGoHome: () => void;
};

export default function NoticeView({ themeAction, onGoHome }: NoticeViewProps) {
  return (
    <div className="main-stage tool-page notice-page">
      <div className="page-toolbar tool-page-hero notice-page-hero">
        <div className="page-title-block">
          <span className="page-kicker">Notice</span>
          <h1>공지사항</h1>
          <p>업데이트 내역과 안내사항을 한 번에 확인합니다.</p>
        </div>
        <div className="page-toolbar-actions">
          {themeAction}
          <button type="button" className="ghost-btn page-home-btn" onClick={onGoHome}>
            홈으로
          </button>
        </div>
      </div>

      <main className="notice-page-layout">
        <section className="notice-page-list-card" aria-labelledby="notice-list-title">
          <div className="panel-head">
            <h2 id="notice-list-title">전체 공지</h2>
          </div>
          <div className="notice-list">
            {NOTICE_ITEMS.map((item) => (
              <article key={`${item.date}-${item.title}`} className="notice-item">
                <span>{item.date}</span>
                <strong>{item.title}</strong>
                {item.body.split("\n\n").map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </article>
            ))}
          </div>
        </section>

        <aside className="notice-page-inquiry-card" aria-labelledby="notice-inquiry-title">
          <h2 id="notice-inquiry-title">비공개 문의</h2>
          <a className="ghost-btn" href="/contact/">문의 작성 · 답변 확인</a>
        </aside>
      </main>
    </div>
  );
}
