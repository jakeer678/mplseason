import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import { approvedPlayersPrintHtml } from "../src/lib/approved-players-print.ts";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const player = {
  registrationId: "MBCL2-123", fullName: "Ravi", mobileNumber: "9876543210", role: "Bowler", village: "Malla B",
};

test("print output includes every player and the credit in the repeating header", () => {
  const players = Array.from({ length: 75 }, (_, index) => ({ ...player, registrationId: `ID-${index}` }));
  const html = approvedPlayersPrintHtml(players);
  assert.equal((html.match(/<td>ID-/g) ?? []).length, 75);
  assert.match(html, /Approved players \(75\)/);
  assert.match(html, /<thead>\s*<tr><th class="credit" colspan="6">Developed by Jakeer sasanoor<\/th>/);
  assert.match(html, /\.credit \{ text-align: right; font-size: 10px;/);
  assert.match(html, /lang="kn">ಎಂ\.ಪಿ\.ಎಲ್\. - ಸೀಸನ್ ೨<\/p>/);
  assert.match(html, /thead \{ display: table-header-group;/);
});

test("player values are escaped while non-English text is preserved", () => {
  const html = approvedPlayersPrintHtml([{ ...player, fullName: '<script>alert("name")</script>', village: "ಮಲ್ಲಾ & B" }]);
  assert.ok(!html.includes('<script>alert("name")</script>'));
  assert.ok(html.includes("&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;"));
  assert.ok(html.includes("ಮಲ್ಲಾ &amp; B"));
  assert.match(approvedPlayersPrintHtml([]), /No approved players yet/);
});

function loadRoute(admin, db) {
  const source = readFileSync(new URL("../src/app/api/admin/players/print/route.ts", import.meta.url), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  vm.runInNewContext(code, {
    exports, Response, console,
    require: (name) => {
      if (name === "next/server") return { NextResponse: Response };
      if (name === "@/lib/auth") return { requireAdmin: async () => admin };
      if (name === "@/lib/db") return { getDb: async () => db };
      if (name === "@/lib/approved-players-print") return { approvedPlayersPrintHtml };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports.GET;
}

test("print route requires an admin before accessing player data", async () => {
  const response = await loadRoute(null, { collection: () => { throw new Error("Must not query"); } })();
  assert.equal(response.status, 401);
});

test("print route downloads all approved records without pagination or other filters", async () => {
  let filter;
  const db = {
    collection: (name) => {
      assert.equal(name, "players");
      return {
        find: (value) => {
          filter = value;
          return { sort: () => ({ toArray: async () => [player] }) };
        },
      };
    },
  };
  const response = await loadRoute({ id: "admin" }, db)();
  assert.equal(JSON.stringify(filter), '{"status":"Approved"}');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.match(await response.text(), /MBCL2-123/);
});
