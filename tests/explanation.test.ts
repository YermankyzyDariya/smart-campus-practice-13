import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAvailability, validateInputs } from "../src/lib/availability.ts";
import { demoAdapter, explainAvailability, SYSTEM_INSTRUCTION } from "../src/lib/explanation.ts";

const confirmed = checkAvailability({
  now: 540, blocked: false, existing: [{ start: 600, end: 660 }], start: 630, end: 690,
});
const facts = {
  room: "Study Room A101" as const, start: 630, end: 690,
  status: confirmed.status, reason: confirmed.reason,
};

test("mock explains the confirmed overlap and receives structured context", async () => {
  const result = await explainAvailability(facts, confirmed.message, (request) => {
    assert.equal(request.instruction, SYSTEM_INSTRUCTION);
    assert.deepEqual(request.facts, facts);
    return demoAdapter("mock")(request);
  });
  assert.deepEqual(result, { source: "mock", text: "Part of your requested time overlaps an existing booking." });
});

for (const mode of ["timeout", "error", "missing-key"] as const) {
  test(`${mode} uses confirmed message as fallback`, async () => {
    assert.deepEqual(await explainAvailability(facts, confirmed.message, demoAdapter(mode), 10),
      { source: "fallback", text: confirmed.message });
  });
}

for (const [label, output] of Object.entries({
  contradiction: "The room is available.",
  inventedDetails: "A class has booked this room.",
  empty: "",
  malformed: { text: "Overlap" },
  overlong: "x".repeat(181),
})) {
  test(`${label} adapter output falls back`, async () => {
    assert.deepEqual(await explainAvailability(facts, confirmed.message, async () => output),
      { source: "fallback", text: confirmed.message });
  });
}

for (const [label, start] of Object.entries({ empty: "", malformed: "660.5", overlong: "00000000000000660" })) {
  test(`${label} start input is rejected`, () => {
    assert.equal(validateInputs(start, "720").ok, false);
  });
}
