import { useEffect, useRef, useState } from "react";
import type { SkillMeta } from "../types";

export function useRollPreview(pool: SkillMeta[]) {
  const [preview, setPreview] = useState<SkillMeta[] | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function roll(complete: () => void, duration = 720) {
    if (preview || !pool.length) return;
    function tick(remaining: number) {
      if (remaining <= 0) {
        complete();
        setPreview(null);
        return;
      }
      setPreview(Array.from({ length: 3 }, () => pool[Math.floor(Math.random() * pool.length)]));
      timer.current = window.setTimeout(() => tick(remaining - 80), 80);
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) complete();
    else tick(duration);
  }
  return { preview, roll };
}
