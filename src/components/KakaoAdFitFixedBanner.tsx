import { useEffect, useRef } from "react";

const KAKAO_ADFIT_SCRIPT_SRC = "https://t1.kakaocdn.net/kas/static/ba.min.js";
const KAKAO_ADFIT_BOTTOM_UNIT = "DAN-liZUYElBnSJmrdve";
const KAKAO_ADFIT_PC_BOTTOM_UNIT = "DAN-txLtDHwa08Yk9jUg";
const KAKAO_ADFIT_SIDE_UNIT = "DAN-QB9RMdZh1o49GHe6";
const KAKAO_ADFIT_MOBILE_TOP_UNIT = "DAN-mzOAh4ii66DEoLwq";
const KAKAO_ADFIT_MOBILE_MID_UNIT = "DAN-dEaKCISEB3UejEIK";
const KAKAO_ADFIT_MOBILE_RESULT_UNIT = "DAN-ufyRY1ZyXA1FMu6d";
const KAKAO_ADFIT_SKILL_SCORE_UNIT = "DAN-Y4fem4VHDrVfc6P3";
const slots = new Set<HTMLElement>();
const scanned = new WeakSet<HTMLElement>();
let pending = false;
let failed = false;

type KakaoAdFitFixedBannerProps = {
  enabled: boolean;
  showSide?: boolean;
};

type KakaoAdFitSlotProps = {
  className?: string;
  adUnit: string;
  width: number;
  height: number;
  slot: string;
};

function needsScan(slot: HTMLElement) {
  return slot.isConnected && !scanned.has(slot) && slot.getClientRects().length > 0
    && !slot.querySelector("iframe");
}

// Batch new visible slots. The SDK scans the document when it executes, so
// slots mounted during the download are included without a second request.
function scheduleScan() {
  if (pending || failed) return;
  pending = true;
  window.requestAnimationFrame(() => {
    if (![...slots].some(needsScan)) {
      pending = false;
      return;
    }
    loadAdFit(false);
  });
}

function loadAdFit(retry: boolean) {
  document.querySelector("script[data-v26-kakao-adfit]")?.remove();
  const script = document.createElement("script");
  script.async = true;
  script.dataset.v26KakaoAdfit = "true";
  script.onload = () => {
    for (const slot of slots) {
      if (slot.getClientRects().length) scanned.add(slot);
    }
    pending = false;
  };
  script.onerror = () => {
    // Retry only the SDK download, never empty inventory or served ads.
    if (!retry) {
      window.setTimeout(() => {
        if ([...slots].some(needsScan)) loadAdFit(true);
        else pending = false;
      }, 1000);
      return;
    }
    failed = true;
    pending = false;
    document.body.classList.add("adfit-unavailable");
  };
  script.src = KAKAO_ADFIT_SCRIPT_SRC;
  document.body.appendChild(script);
}

function KakaoAdFitIns({ adUnit, width, height }: Omit<KakaoAdFitSlotProps, "className">) {
  return (
    <ins
      className="kakao_ad_area"
      style={{ display: "none" }}
      data-ad-unit={adUnit}
      data-ad-width={String(width)}
      data-ad-height={String(height)}
    />
  );
}

function KakaoAdFitSlot({ className, adUnit, width, height, slot }: KakaoAdFitSlotProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    slots.add(element);
    const check = () => {
      if (needsScan(element)) scheduleScan();
    };
    const observer = new ResizeObserver(check);
    observer.observe(element);
    check();
    return () => {
      observer.disconnect();
      slots.delete(element);
    };
  }, [adUnit]);

  return (
    <aside ref={ref} className={className} aria-label="광고">
      <KakaoAdFitIns adUnit={adUnit} width={width} height={height} slot={slot} />
    </aside>
  );
}

export default function KakaoAdFitFixedBanner({
  enabled,
  showSide = true,
}: KakaoAdFitFixedBannerProps) {
  useEffect(() => {
    if (typeof document === "undefined") return;

    document.body.classList.toggle("has-fixed-adfit-ad", enabled);

    if (!enabled) {
      return () => {
        document.body.classList.remove("has-fixed-adfit-ad");
      };
    }

    return () => {
      document.body.classList.remove("has-fixed-adfit-ad");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <KakaoAdFitSlot
        className="kakao-adfit-fixed-banner"
        adUnit={KAKAO_ADFIT_BOTTOM_UNIT}
        width={320}
        height={50}
        slot="mobile_bottom_fixed"
      />
      <KakaoAdFitSlot
        className="kakao-adfit-pc-fixed-banner"
        adUnit={KAKAO_ADFIT_PC_BOTTOM_UNIT}
        width={728}
        height={90}
        slot="pc_bottom_fixed"
      />
      {showSide && (
        <KakaoAdFitSlot
          className="kakao-adfit-side-banner kakao-adfit-side-banner-left"
          adUnit={KAKAO_ADFIT_SIDE_UNIT}
          width={160}
          height={600}
          slot="pc_left_side"
        />
      )}
    </>
  );
}

export function KakaoAdFitPcSideBanner({
  enabled,
  side,
}: KakaoAdFitFixedBannerProps & { side: "left" | "right" }) {
  if (!enabled) return null;

  return (
    <KakaoAdFitSlot
      className={`kakao-adfit-inline-side-banner kakao-adfit-inline-side-banner-${side}`}
      adUnit={KAKAO_ADFIT_SIDE_UNIT}
      width={160}
      height={600}
      slot={`skill_quiz_${side}_side`}
    />
  );
}

export function KakaoAdFitMobileTopBanner({ enabled }: KakaoAdFitFixedBannerProps) {
  if (!enabled) return null;

  return (
    <KakaoAdFitSlot
      className="kakao-adfit-mobile-top-banner"
      adUnit={KAKAO_ADFIT_MOBILE_TOP_UNIT}
      width={320}
      height={100}
      slot="mobile_top"
    />
  );
}

export function KakaoAdFitMobileMidBanner({
  enabled,
  unit = KAKAO_ADFIT_MOBILE_MID_UNIT,
}: KakaoAdFitFixedBannerProps & { unit?: string }) {
  if (!enabled) return null;

  return (
    <KakaoAdFitSlot
      className="kakao-adfit-mobile-mid-banner"
      adUnit={unit}
      width={320}
      height={50}
      slot="mobile_mid"
    />
  );
}

export function KakaoAdFitSkillScoreBanner({ enabled }: KakaoAdFitFixedBannerProps) {
  if (!enabled) return null;

  return (
    <KakaoAdFitSlot
      className="kakao-adfit-skill-score-banner"
      adUnit={KAKAO_ADFIT_SKILL_SCORE_UNIT}
      width={728}
      height={90}
      slot="skill_score_inline"
    />
  );
}

export function KakaoAdFitMobileResultBanner({ enabled }: KakaoAdFitFixedBannerProps) {
  if (!enabled) return null;

  return (
    <KakaoAdFitSlot
      className="kakao-adfit-mobile-mid-banner"
      adUnit={KAKAO_ADFIT_MOBILE_RESULT_UNIT}
      width={320}
      height={50}
      slot="mobile_result"
    />
  );
}

