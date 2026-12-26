import assert from "node:assert/strict";
import test from "node:test";
import { isRegistrationClosed, registrationDeadline } from "../src/lib/registration.ts";

test("registration stays open through the existing deadline and closes immediately after", () => {
  const date = "2026-12-16";
  const deadline = Date.parse("2026-12-17T00:00:00Z");
  assert.equal(registrationDeadline(date), deadline);
  assert.equal(isRegistrationClosed(date, deadline - 1), false);
  assert.equal(isRegistrationClosed(date, deadline), false);
  assert.equal(isRegistrationClosed(date, deadline + 1), true);
});

test("an absent or invalid closing date preserves the existing open behavior", () => {
  for (const date of [null, undefined, "", "invalid"]) {
    assert.equal(registrationDeadline(date), null);
    assert.equal(isRegistrationClosed(date, Date.now()), false);
  }
});
