import { useState } from "react";
import { demoAdapter, explainAvailability, type DemoMode, type ExplanationContext } from "@/lib/explanation";

export function ExplanationPanel({ context, fallback }: {
  context: ExplanationContext;
  fallback: string;
}) {
  const [mode, setMode] = useState<DemoMode>("mock");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof explainAvailability>> | null>(null);

  async function handleExplain() {
    setBusy(true);
    setResult(null);
    setResult(await explainAvailability(context, fallback, demoAdapter(mode)));
    setBusy(false);
  }

  return (
    <section aria-label="Availability explanation" className="mt-4 rounded-xl border border-purple-100 bg-white p-4">
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" disabled={busy} onClick={handleExplain}
          className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          Explain availability
        </button>
        <label className="text-sm text-slate-700">
          Explanation demo mode
          <select value={mode} disabled={busy} onChange={(event) => {
            setMode(event.target.value as DemoMode);
            setResult(null);
          }} className="ml-2 rounded border border-slate-300 p-1">
            <option value="mock">Normal (mock)</option>
            <option value="timeout">Simulate timeout</option>
            <option value="error">Simulate API error</option>
            <option value="missing-key">Simulate missing API key</option>
          </select>
        </label>
      </div>
      <div role="status">
        {busy && <p className="mt-3 text-sm">Preparing explanation…</p>}
        {result && (
          <div className="mt-3 text-sm">
            <p className="font-semibold">{result.source === "mock" ? "Generated explanation (mock)" : "Fallback explanation"}</p>
            <p>{result.text}</p>
          </div>
        )}
      </div>
    </section>
  );
}
