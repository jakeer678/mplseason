import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");

test("fireworks and confetti continue until the celebration closes", () => {
  const source = readFileSync(new URL("../src/components/auction/sold-celebration.tsx", import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const cleanups = [];
  let callback;
  let nextId = 0;
  let cancelled;
  let strokes = 0;
  let confetti = 0;
  const ctx = {
    setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() { strokes++; }, save() {}, translate() {}, rotate() {},
    fillRect() { confetti++; }, restore() {},
  };
  const canvas = { getContext: () => ctx };
  const window = {
    matchMedia: () => ({ matches: false }), innerWidth: 800, innerHeight: 600, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {},
  };
  const react = {
    useRef: (value) => ({ current: value === null ? canvas : value }),
    useEffect: (effect) => { const cleanup = effect(); if (cleanup) cleanups.push(cleanup); },
  };
  const exports = {};
  vm.runInNewContext(code, {
    exports, window,
    require: (name) => {
      if (name === "react") return react;
      if (name === "react/jsx-runtime") return { jsx() {}, jsxs() {} };
      if (name === "./use-auction") return { pts: String };
      throw new Error(`Unexpected import: ${name}`);
    },
    requestAnimationFrame: (fn) => { callback = fn; return ++nextId; },
    cancelAnimationFrame: (id) => { cancelled = id; },
  });
  exports.SoldCelebration({ data: { player: "Player", team: "Team", amount: 100 }, onClose() {} });
  for (let frame = 0; frame < 1200; frame++) {
    assert.equal(typeof callback, "function", `animation stopped at frame ${frame}`);
    const next = callback;
    callback = undefined;
    next();
    if (frame === 999) { strokes = 0; confetti = 0; }
  }
  assert.ok(strokes > 0, "fireworks should still be drawn after 1000 frames");
  assert.ok(confetti > 0, "confetti should still be drawn after 1000 frames");
  cleanups.forEach((cleanup) => cleanup());
  assert.equal(cancelled, nextId);
});
