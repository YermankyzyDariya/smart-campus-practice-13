import type { CheckResult } from "./availability";

export const SYSTEM_INSTRUCTION =
  "Explain the supplied room availability result in one short sentence for a student. Use only the supplied facts and reason code. Preserve the confirmed status. Never add booking details or claim a booking was made.";

export type ExplanationContext = Readonly<{
  room: "Study Room A101";
  start: number;
  end: number;
  status: CheckResult["status"];
  reason: CheckResult["reason"];
}>;

export type DemoMode = "mock" | "timeout" | "error" | "missing-key";

const approvedText: Record<CheckResult["reason"], string> = {
  available: "You can use this room during the requested time window.",
  blocked: "The room is temporarily blocked.",
  invalid: "Choose a valid time window within the same day with the start before the end.",
  past: "Choose a start time after the current demo time.",
  duration: "Choose a shorter time window within the room’s time limit.",
  overlap: "Part of your requested time overlaps an existing booking.",
};

export type Adapter = (request: {
  instruction: string;
  facts: ExplanationContext;
}) => Promise<unknown>;

export function demoAdapter(mode: DemoMode): Adapter {
  return async ({ facts }) => {
    switch (mode) {
      case "timeout": return new Promise<never>(() => {});
      case "error": throw new Error("Simulated API failure");
      case "missing-key": throw new Error("Simulated missing API key");
      case "mock": return approvedText[facts.reason];
    }
  };
}

export async function explainAvailability(
  facts: ExplanationContext,
  fallback: string,
  adapter: Adapter,
  timeoutMs = 800,
): Promise<{ source: "mock" | "fallback"; text: string }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error("Explanation timed out")), timeoutMs);
    });
    const output = await Promise.race([adapter({ instruction: SYSTEM_INSTRUCTION, facts }), timeout]);
    // Accept only a fact-checked sentence for the confirmed reason and status.
    if ((facts.reason === "available") !== (facts.status === "available") || output !== approvedText[facts.reason]) {
      return { source: "fallback", text: fallback };
    }
    return { source: "mock", text: approvedText[facts.reason] };
  } catch {
    return { source: "fallback", text: fallback };
  } finally {
    clearTimeout(timer);
  }
}
