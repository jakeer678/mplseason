import assert from "node:assert/strict";
import test from "node:test";
import { noticeReducer } from "../src/components/auction/notice-queue.ts";

const initial = () => ({ initialized: false, seen: null, queue: [] });
const event = (seq, type = "SOLD") => ({
  seq, type, playerName: `Player ${seq}`, photoSrc: null, role: null, teamName: "Team", amount: 100,
});
const receive = (state, value) => noticeReducer(state, { type: "event", event: value });
const dismiss = (state, value) => noticeReducer(state, { type: "dismiss", event: value });

test("the first sale after an empty initial state is shown and repeated polls do not replay it", () => {
  const sale = event(1);
  let state = receive(initial(), null);
  state = receive(state, sale);
  state = receive(state, { ...sale });
  assert.deepEqual(state.queue, [sale]);
  state = dismiss(state, sale);
  assert.deepEqual(receive(state, { ...sale }).queue, []);
});

test("existing events are not replayed on load, and subsequent notices wait for dismissal", () => {
  const old = event(1);
  const sale = event(2);
  const next = event(3);
  let state = receive(initial(), old);
  assert.deepEqual(state.queue, []);
  state = receive(receive(state, sale), next);
  assert.deepEqual(state.queue, [sale, next]);
  state = dismiss(state, sale);
  assert.deepEqual(state.queue, [next]);
  assert.deepEqual(dismiss(state, sale).queue, [next]);
});

test("reset events permit a reused sequence and non-sale events are not displayed", () => {
  const sale = event(1);
  let state = receive(initial(), sale);
  state = receive(state, null);
  state = receive(state, sale);
  state = receive(state, event(2, "UNDO"));
  assert.deepEqual(state.queue, [sale]);
});
