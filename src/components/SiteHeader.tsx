import { ToolIcon, ToolMenu } from "./ToolMenu";
import type { Session } from "@supabase/supabase-js";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ToolView } from "../types";

type SiteHeaderProps = {
  authDisplayName: string | null;
  authSession: Session | null;
  currentView: ToolView;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  onSelectView: (view: ToolView) => void;
  supabaseReady: boolean;
  themeAction?: ReactNode;
};

const primaryNav = [["home", "홈"], ["calculator", "계산기"], ["simulator", "시뮬레이터"],
  ["lineupSkill", "라인업"], ["ranking", "랭킹"], ["skillQuiz", "스잘알"]] as const;

export default function SiteHeader({
  authDisplayName,
  authSession,
  currentView,
  onGoogleLogin,
  onGoogleLogout,
  onSelectView,
  supabaseReady,
  themeAction,
}: SiteHeaderProps) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const displayName = authDisplayName ?? "Google 사용자";
  const email = authSession?.user.email ?? null;

  useEffect(() => {
    if (!accountMenuOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  return (
    <header className="hub hub-header">
      <div className="bar">
        <button className="brand" onClick={() => onSelectView("home")}>
          <img src="/brand/v26-lab-app-icon.svg" alt="" />v26-lab
        </button>
        <nav className="primary-nav" aria-label="주요 기능">
          {primaryNav.map(([view, title]) => (
            <button key={view} aria-current={currentView === view ? "page" : undefined}
              onClick={() => onSelectView(view)}>{title}</button>
          ))}
        </nav>
        <div className="actions">
          <a className="play" href="/idle-dev-game/index.html"><ToolIcon name="bat" />타자 키우기</a>
          {themeAction}
          <div className="home-auth-card" ref={accountMenuRef}>
            {authSession ? (
              <button
                type="button"
                className="home-auth-button home-auth-button-user"
                onClick={() => setAccountMenuOpen((open) => !open)}
                aria-label="계정 메뉴"
                aria-expanded={accountMenuOpen}
              >
                <ToolIcon name="person" />
                <span>{displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                className="home-auth-button"
                disabled={!supabaseReady}
                onClick={() => {
                  setAccountMenuOpen(false);
                  onGoogleLogin();
                }}
                aria-label="로그인"
              >
                <ToolIcon name="person" />
                <span>로그인</span>
              </button>
            )}
            {authSession && accountMenuOpen && (
              <div className="home-account-menu" role="menu">
                <div className="home-account-menu-user">
                  <span>로그인 중</span>
                  <strong>{displayName}</strong>
                  {email ? <em>{email}</em> : null}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onSelectView("lineupSkill");
                  }}
                >
                  라인업 스킬
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onGoogleLogout();
                  }}
                >
                  로그아웃
                </button>
              </div>
            )}
          </div>
          <ToolMenu compact onSelectView={onSelectView} />
        </div>
      </div>
    </header>
  );
}
