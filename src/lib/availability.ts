export const MAX_BOOKING_MINUTES = 120;

export type Booking = { start: number; end: number };

export type CheckInput = {
  now: number;
  blocked: boolean;
  existing: Booking[];
  start: number;
  end: number;
};

export type CheckResult =
  | { status: "available"; reason: "available"; message: string }
  | { status: "unavailable"; reason: "blocked" | "invalid" | "past" | "duration" | "overlap"; message: string };

/**
 * Pure availability check for a single room.
 * Assumes `start` and `end` are already-validated integer minutes after midnight.
 * Never mutates `existing`.
 *
 * AC1: 0 <= start < end <= 1440, start strictly > now.
 * AC2: (end - start) <= 120.
 * AC3: blocked => reject.
 * AC4: overlap when start < bookingEnd && end > bookingStart (touching ok).
 */
export function checkAvailability(input: CheckInput): CheckResult {
  const { now, blocked, existing, start, end } = input;

  if (blocked) {
    return {
      status: "unavailable",
      reason: "blocked",
      message: "Study Room A101 is currently blocked and cannot be booked.",
    };
  }

  if (!(start >= 0 && end <= 1440 && start < end)) {
    return {
      status: "unavailable",
      reason: "invalid",
      message:
        "Invalid time range. Start must be at least 0, end at most 1440, and start must be before end.",
    };
  }

  if (!(start > now)) {
    return {
      status: "unavailable",
      reason: "past",
      message: `Start time must be strictly after the current simulated time (${formatTime(now)}).`,
    };
  }

  const duration = end - start;
  if (duration > MAX_BOOKING_MINUTES) {
    return {
      status: "unavailable",
      reason: "duration",
      message: `Requested duration is ${duration} minutes. Maximum allowed is ${MAX_BOOKING_MINUTES} minutes. Please reduce your booking duration by ${duration - MAX_BOOKING_MINUTES} minute(s) and try again.`,
    };
  }

  for (const booking of existing) {
    if (start < booking.end && end > booking.start) {
      return {
        status: "unavailable",
        reason: "overlap",
        message: `Overlaps an existing booking from ${formatTime(booking.start)} to ${formatTime(booking.end)}.`,
      };
    }
  }

  return {
    status: "available",
    reason: "available",
    message: `Study Room A101 is available from ${formatTime(start)} to ${formatTime(end)} (${duration} min).`,
  };
}

export type FieldError = { field: "start" | "end"; message: string };

/**
 * Validates raw input strings before availability is checked.
 * Rejects empty fields and fractional values.
 */
export function validateInputs(
  startStr: string,
  endStr: string
): { ok: true; start: number; end: number } | { ok: false; errors: FieldError[] } {
  const errors: FieldError[] = [];

  const startTrim = startStr.trim();
  const endTrim = endStr.trim();

  let start: number | null = null;
  let end: number | null = null;

  if (startStr.length > 16) {
    errors.push({ field: "start", message: "Time input is too long (maximum 16 characters)." });
  } else if (startTrim === "") {
    errors.push({ field: "start", message: "Start time is required." });
  } else if (!/^-?\d+$/.test(startTrim)) {
    errors.push({
      field: "start",
      message: "Start must be a whole number of minutes (no fractions).",
    });
  } else {
    start = Number(startTrim);
  }

  if (endStr.length > 16) {
    errors.push({ field: "end", message: "Time input is too long (maximum 16 characters)." });
  } else if (endTrim === "") {
    errors.push({ field: "end", message: "End time is required." });
  } else if (!/^-?\d+$/.test(endTrim)) {
    errors.push({
      field: "end",
      message: "End must be a whole number of minutes (no fractions).",
    });
  } else {
    end = Number(endTrim);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, start: start as number, end: end as number };
}

/** Convert minutes after midnight to HH:MM. 1440 => 24:00. */
export function formatTime(minutes: number): string {
  if (minutes === 1440) return "24:00";
  const clamped = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Format a raw input string as a clock time, or an em dash when it is not a
 * valid integer in [0, 1440]. Only valid values are ever formatted; this does
 * not accept fractions, empty strings, or out-of-range integers.
 */
export function formatInputTime(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === "") return "—";
  if (!/^-?\d+$/.test(trimmed)) return "—";
  const value = Number(trimmed);
  if (!Number.isInteger(value)) return "—";
  if (value < 0 || value > 1440) return "—";
  return formatTime(value);
}
