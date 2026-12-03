import { useMemo, useRef, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  DoorClosed,
  Lock,
  MapPin,
  Timer,
  XCircle,
} from "lucide-react";
import {
  checkAvailability,
  formatInputTime,
  formatTime,
  MAX_BOOKING_MINUTES,
  validateInputs,
  type Booking,
  type CheckResult,
  type FieldError,
} from "@/lib/availability";

import { ExplanationPanel } from "@/ExplanationPanel";

const SIM_NOW = 540; // 09:00
const INITIAL_BOOKINGS: Booking[] = [{ start: 600, end: 660 }]; // 10:00–11:00

export default function App() {
  const [now] = useState(SIM_NOW);
  const [blocked, setBlocked] = useState(false);
  const [existing] = useState<Booking[]>(INITIAL_BOOKINGS);

  const [startStr, setStartStr] = useState("");
  const [endStr, setEndStr] = useState("");

  const checkId = useRef(0);
  const [checked, setChecked] = useState<{ id: number; start: number; end: number; result: CheckResult } | null>(null);
  const [errors, setErrors] = useState<FieldError[]>([]);

  const endTimeDisplay = useMemo(() => formatInputTime(endStr), [endStr]);
  const startTimeDisplay = useMemo(
    () => formatInputTime(startStr),
    [startStr]
  );

  // Clear any stale availability result whenever an input that affects the
  // check changes. A new "Check availability" press is required to show
  // another result.
  function clearResult() {
    setChecked(null);
    setErrors([]);
  }

  function handleChangeStart(v: string) {
    setStartStr(v);
    clearResult();
  }

  function handleChangeEnd(v: string) {
    setEndStr(v);
    clearResult();
  }

  function handleToggleBlocked(v: boolean) {
    setBlocked(v);
    clearResult();
  }

  function handleCheck() {
    const validation = validateInputs(startStr, endStr);
    if (!validation.ok) {
      setErrors(validation.errors);
      setChecked(null);
      return;
    }

    const res = checkAvailability({
      now,
      blocked,
      existing,
      start: validation.start,
      end: validation.end,
    });
    setErrors([]);
    setChecked({ id: ++checkId.current, start: validation.start, end: validation.end, result: res });
  }

  function handleReset() {
    setStartStr("");
    setEndStr("");
    setChecked(null);
    setErrors([]);
  }

  const startError = errors.find((e) => e.field === "start");
  const endError = errors.find((e) => e.field === "end");

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50 px-4 py-8 text-slate-800">
      <div className="mx-auto w-full max-w-2xl">
        <Header />

        <RoomCard now={now} blocked={blocked} existing={existing} />

        <CheckerForm
          now={now}
          blocked={blocked}
          onToggleBlocked={handleToggleBlocked}
          startStr={startStr}
          endStr={endStr}
          onChangeStart={handleChangeStart}
          onChangeEnd={handleChangeEnd}
          startTimeDisplay={startTimeDisplay}
          endTimeDisplay={endTimeDisplay}
          startError={startError?.message}
          endError={endError?.message}
          onCheck={handleCheck}
          onReset={handleReset}
        />

        {checked && (
          <>
            <ResultBanner result={checked.result} />
            <ExplanationPanel
              key={checked.id}
              context={{
                room: "Study Room A101",
                start: checked.start,
                end: checked.end,
                status: checked.result.status,
                reason: checked.result.reason,
              }}
              fallback={checked.result.message}
            />
          </>
        )}
      </div>
    </div>
  );
}

function Header() {
  return (
    <header className="mb-6">
      <div className="mb-3 flex items-center gap-2 text-purple-700">
        <MapPin className="h-5 w-5" aria-hidden />
        <span className="text-sm font-semibold uppercase tracking-wider">
          Smart Campus
        </span>
      </div>
      <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
        Room Availability Checker
      </h1>
      <p className="mt-2 text-base text-slate-600">
        Check whether Study Room A101 is free for your requested time. This tool
        only checks availability — it does not create or confirm bookings.
      </p>
    </header>
  );
}

function RoomCard({
  now,
  blocked,
  existing,
}: {
  now: number;
  blocked: boolean;
  existing: Booking[];
}) {
  return (
    <section
      aria-label="Room information"
      className="mb-6 overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-4 border-b border-purple-50 bg-gradient-to-r from-purple-600 to-violet-600 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <DoorClosed className="h-6 w-6" aria-hidden />
          </div>
          <div>
            <h2 className="text-xl font-bold leading-tight">Study Room A101</h2>
            <p className="text-sm text-purple-100">Library, Floor 1</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium">
          <CalendarClock className="h-4 w-4" aria-hidden />
          <span>
            Simulated now:{" "}
            <time className="font-semibold tabular-nums">{formatTime(now)}</time>
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Existing bookings
          </h3>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              blocked
                ? "bg-rose-100 text-rose-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {blocked ? (
              <>
                <Lock className="h-3 w-3" aria-hidden /> Blocked
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3" aria-hidden /> Operational
              </>
            )}
          </span>
        </div>

        {existing.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">
            No existing bookings.
          </p>
        ) : (
          <ul className="space-y-2">
            {existing.map((b, i) => (
              <li
                key={i}
                className="flex items-center justify-between rounded-lg border border-purple-100 bg-purple-50/50 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-700">
                  Booking {i + 1}
                </span>
                <span className="tabular-nums font-semibold text-purple-700">
                  {formatTime(b.start)} – {formatTime(b.end)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function CheckerForm({
  now,
  blocked,
  onToggleBlocked,
  startStr,
  endStr,
  onChangeStart,
  onChangeEnd,
  startTimeDisplay,
  endTimeDisplay,
  startError,
  endError,
  onCheck,
  onReset,
}: {
  now: number;
  blocked: boolean;
  onToggleBlocked: (v: boolean) => void;
  startStr: string;
  endStr: string;
  onChangeStart: (v: string) => void;
  onChangeEnd: (v: string) => void;
  startTimeDisplay: string;
  endTimeDisplay: string;
  startError?: string;
  endError?: string;
  onCheck: () => void;
  onReset: () => void;
}) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onCheck();
      }}
      aria-label="Availability check form"
      className="rounded-2xl border border-purple-100 bg-white p-5 shadow-sm sm:p-6"
    >
      <h3 className="mb-1 text-lg font-bold text-slate-900">
        Request a time window
      </h3>
      <p className="mb-4 text-sm text-slate-600">
        Enter times as <strong>integer minutes after midnight</strong>. For
        example, <span className="font-semibold text-purple-700">600</span> =
        10:00 and <span className="font-semibold text-purple-700">1440</span> =
        24:00 (end of day).
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <NumberField
          id="start"
          label="Start (minutes after midnight)"
          value={startStr}
          onChange={onChangeStart}
          hint={`Preview: ${startTimeDisplay} · must be after ${formatTime(now)}`}
          error={startError}
          min={0}
          max={1440}
        />
        <NumberField
          id="end"
          label="End (minutes after midnight)"
          value={endStr}
          onChange={onChangeEnd}
          hint={`Preview: ${endTimeDisplay} · max 1440 (24:00) · max duration ${MAX_BOOKING_MINUTES} min`}
          error={endError}
          min={0}
          max={1440}
        />
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-colors hover:bg-slate-100 focus-within:ring-2 focus-within:ring-purple-500 focus-within:ring-offset-2">
        <input
          type="checkbox"
          checked={blocked}
          onChange={(e) => onToggleBlocked(e.target.checked)}
          className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-400 text-purple-600 focus:ring-purple-500"
        />
        <span>
          <span className="font-semibold text-slate-700">
            Room blocked (for testing)
          </span>
          <span className="block text-slate-500">
            When checked, every availability request is rejected.
          </span>
        </span>
      </label>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 active:scale-[0.99]"
        >
          <Timer className="h-4 w-4" aria-hidden />
          Check availability
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
        >
          Reset
        </button>
      </div>
    </form>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  min,
  max,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint: string;
  error?: string;
  min: number;
  max: number;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        step={1}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. 600"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        className={`w-full rounded-xl border px-3.5 py-2.5 text-base text-slate-900 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-1 ${
          error ? "border-rose-400 bg-rose-50" : "border-slate-300 bg-white"
        }`}
      />
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
        {hint}
      </p>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 text-xs font-medium text-rose-600"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function ResultBanner({ result }: { result: CheckResult }) {
  const isAvailable = result.status === "available";
  return (
    <section
      aria-live="polite"
      className={`mt-6 rounded-2xl border p-5 shadow-sm transition-all ${
        isAvailable
          ? "border-emerald-200 bg-emerald-50"
          : "border-rose-200 bg-rose-50"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isAvailable ? "bg-emerald-100" : "bg-rose-100"
          }`}
        >
          {isAvailable ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden />
          ) : (
            <XCircle className="h-6 w-6 text-rose-600" aria-hidden />
          )}
        </div>
        <div>
          <p
            className={`text-base font-bold ${
              isAvailable ? "text-emerald-800" : "text-rose-800"
            }`}
          >
            {isAvailable ? "Available" : "Unavailable"}
          </p>
          <p
            className={`mt-0.5 text-sm ${
              isAvailable ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {result.message}
          </p>
        </div>
      </div>
    </section>
  );
}
