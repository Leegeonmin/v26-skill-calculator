import { useEffect, useRef, useState } from "react";
import config from "./calculatorAds.json";

type Arm = "A" | "B";
const key = "v26:calc-mid:v1";
const valid = (id: string) => /^DAN-[a-zA-Z0-9_-]+$/.test(id);
const enabled = config.enabled && valid(config.A) && valid(config.B) && config.A !== config.B;

function assign(): Arm | null {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "A" || saved === "B") return saved;
    const arm = crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "A" : "B";
    localStorage.setItem(key, arm);
    return arm;
  } catch {
    // Storage unavailable: keep the existing banner outside the experiment.
    return null;
  }
}

export function useCalculatorAd(complete: boolean) {
  const [media] = useState(() => enabled ? window.matchMedia("(max-width: 900px)") : null);
  const [arm, setArm] = useState(() => media?.matches ? assign() : null);
  const [eligible, setEligible] = useState(() => media?.matches ?? true);
  const entered = useRef(false);
  const completed = useRef(false);
  const previous = useRef(complete);

  useEffect(() => {
    if (!media || eligible) return;
    const onChange = () => {
      if (media.matches) {
        setArm(assign());
        setEligible(true);
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [media, eligible]);

  useEffect(() => {
    const justCompleted = complete && !previous.current;
    previous.current = complete;
    if (!arm || !media?.matches) return;
    // Count eligible entries independently of ad fill, visibility or interaction.
    if (!entered.current) {
      entered.current = true;
      window.gtag?.("event", "calc_mid_v1_" + arm.toLowerCase());
    }
    if (justCompleted && !completed.current) {
      completed.current = true;
      window.gtag?.("event", "calc_mid_v1_done_" + arm.toLowerCase());
    }
  }, [arm, complete, media]);

  return { eligible, above: arm === "B", unit: arm ? config[arm] : undefined };
}
