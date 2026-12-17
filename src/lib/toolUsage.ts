import { createContext, useContext, useEffect, useRef } from "react";
import type { ToolView } from "../types";

type ToolAction = "calculate" | "compare" | "simulate" | "edit_lineup" | "load_lineup"
  | "answer" | "join_season" | "roll" | "submit_result";

export function createToolUsageTracker(tool: ToolView) {
  let sent = false;
  return (action: ToolAction) => {
    if (sent || !window.gtag) return;
    sent = true;
    window.gtag("event", "tool_used", { tool_name: tool, action });
  };
}

export const ToolUsageContext = createContext<(action: ToolAction) => void>(() => {});

// A result already visible on arrival is a page view. Count a changed, valid result.
export function useToolResult(action: "calculate" | "compare", resultKey: string | null) {
  const track = useContext(ToolUsageContext);
  const previous = useRef(resultKey);
  useEffect(() => {
    if (resultKey !== null && resultKey !== previous.current) track(action);
    previous.current = resultKey;
  }, [action, resultKey, track]);
}
