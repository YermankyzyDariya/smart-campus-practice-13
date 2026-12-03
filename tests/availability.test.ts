import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  checkAvailability,
  type Booking,
  type CheckInput,
} from "../src/lib/availability.ts";

const NOW = 540;

function request(overrides: Partial<CheckInput> = {}): CheckInput {
  return {
    now: NOW,
    blocked: false,
    existing: [],
    start: 600,
    end: 660,
    ...overrides,
  };
}

describe("checkAvailability", () => {
  it("AC1: rejects a start time that is not after the current time", () => {
    const result = checkAvailability(request({ start: 500, end: 560 }));
    assert.equal(result.status, "unavailable");
    assert.match(result.message, /strictly after/);
  });

  it("AC1: rejects a reversed interval where end is before start", () => {
    const result = checkAvailability(request({ start: 660, end: 600 }));
    assert.equal(result.status, "unavailable");
    assert.match(result.message, /Invalid time range/);
  });

  it("AC2: accepts a valid request of exactly 120 minutes", () => {
    const result = checkAvailability(request({ start: 600, end: 720 }));
    assert.equal(result.status, "available");
    assert.match(result.message, /\(120 min\)/);
  });

  it("AC2: rejects a valid request of 121 minutes for duration", () => {
    const result = checkAvailability(request({ start: 600, end: 721 }));
    assert.equal(result.status, "unavailable");
    assert.match(result.message, /Requested duration is 121 minutes/);
  });

  it("AC3: rejects an otherwise valid request when the room is blocked", () => {
    const result = checkAvailability(request({ blocked: true }));
    assert.equal(result.status, "unavailable");
    assert.match(result.message, /currently blocked/);
  });

  it("AC4: rejects a request that overlaps an existing booking", () => {
    const result = checkAvailability(
      request({ start: 630, end: 690, existing: [{ start: 600, end: 660 }] })
    );
    assert.equal(result.status, "unavailable");
    assert.match(result.message, /Overlaps an existing booking/);
  });

  it("AC4: accepts a request that starts exactly when a booking ends", () => {
    const result = checkAvailability(
      request({ start: 660, end: 720, existing: [{ start: 600, end: 660 }] })
    );
    assert.equal(result.status, "available");
  });

  it("AC4: accepts a request that ends exactly when a booking starts", () => {
    const result = checkAvailability(
      request({
        now: 480,
        start: 540,
        end: 600,
        existing: [{ start: 600, end: 660 }],
      })
    );
    assert.equal(result.status, "available");
  });

  it("does not mutate the existing booking fixtures", () => {
    const existing: Booking[] = [{ start: 600, end: 660 }];
    const before = structuredClone(existing);
    checkAvailability(
      request({ start: 630, end: 690, existing })
    );
    assert.deepEqual(existing, before);
  });
});

describe("Duration validation regression", () => {
  it("rejects 121 minutes with actionable feedback", () => {
    const result = checkAvailability(
      request({ start: 660, end: 781 })
    );

    assert.equal(result.status, "unavailable");

    if (result.status === "unavailable") {
      assert.equal(result.reason, "duration");
    }

    assert.equal(
      result.message,
      "Requested duration is 121 minutes. Maximum allowed is 120 minutes. Please reduce your booking duration by 1 minute(s) and try again."
    );
  });

  it("rejects a request with zero duration", () => {
    const result = checkAvailability(
      request({ start: 660, end: 660 })
    );

    assert.equal(result.status, "unavailable");
    assert.match(result.message, /Invalid time range/);
  });
});
