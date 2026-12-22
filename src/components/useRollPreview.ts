import { useLayoutEffect, useRef } from "react";
import { useFormState } from "./useFormState";
import type { SkillMeta } from "../types";

export function useRollPreview(pool: SkillMeta[], formKey = "") {
  const [preview, setPreview] = useFormState<SkillMeta[] | null>(formKey, null);
  const timer = useRef<number | undefined>(undefined);
  useLayoutEffect(() => () => window.clearTimeout(timer.current), [formKey]);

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
