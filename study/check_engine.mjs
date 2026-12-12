import fs from "node:fs";
import assert from "node:assert/strict";
import {
  chosen,
  review,
  bootstrapCSV,
  logsCSV,
  names,
} from "../website/engine.mjs";
const root = new URL("../", import.meta.url),
  index = JSON.parse(fs.readFileSync(new URL("website/index.json", root)));
let methods = 0,
  probes = 0;
for (const meta of index.groups) {
  const group = JSON.parse(
    fs.readFileSync(new URL("website/" + meta.file, root)),
  );
  for (const row of group) {
    for (const method of Object.keys(names)) {
      assert.deepEqual(chosen(row, method), row[method]);
      methods++;
    }
    for (const probe of Object.keys(row.probes)) {
      assert.deepEqual(chosen(row, "native", probe), row.probes[probe]);
      probes++;
    }
    for (const a of [-1, 0, 0.5, 1, 2]) {
      const m = chosen(row, "manual", "base", a);
      assert.equal(m.score, a * row.scores[0] + (1 - a) * row.scores[1]);
      assert.equal(m.weights[0] + m.weights[1], 1);
    }
    const out = review(row, "equal", "base", 0.3, 'literal <note> & "quote"');
    assert.deepEqual(out.saved_record, row);
    assert.equal(out.review_note, 'literal <note> & "quote"');
    assert.equal(bootstrapCSV(row).trim().split("\n").length, 65);
    assert.equal(logsCSV(row).trim().split("\n").length, row.n + 1);
  }
}
assert.equal(methods, 1536);
assert.equal(probes, 768);
console.log(
  "All1536saved method projections,768probes,1280manual blends and exports checked",
);
