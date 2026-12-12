export const names = {
  native: "Original OPERA",
  bounded: "Bounded weights",
  simplex: "Simplex weights",
  equal: "Equal weights",
  best: "Best estimated MSE",
  ridge: "Ridge control",
};
export function chosen(row, method, probe = "base", manual = 0.5) {
  if (method === "manual")
    return {
      weights: [manual, 1 - manual],
      score: manual * row.scores[0] + (1 - manual) * row.scores[1],
      error: null,
    };
  return method === "native" && probe !== "base"
    ? row.probes[probe]
    : row[method];
}
export function review(row, method, probe, manual, note) {
  return {
    study: "Estimate Room",
    paper: "https://arxiv.org/abs/2405.17708v2",
    scope:
      "Authored finite contextual bandits, not original paper benchmarks. Known truth is available only in this diagnostic. A point estimate is not a deployment certificate.",
    selection: { method, probe, manual_is_weight: manual },
    selected: chosen(row, method, probe, manual),
    review_note: note,
    saved_record: row,
  };
}
export function bootstrapCSV(row) {
  return (
    "replicate,IS,WIS\n" +
    row.bootstrap_scores[0]
      .map((v, i) => `${i},${v},${row.bootstrap_scores[1][i]}`)
      .join("\n") +
    "\n"
  );
}
export function logsCSV(row) {
  return (
    "row,context,action,reward\n" +
    row.logs.context
      .map((v, i) => `${i},${v},${row.logs.action[i]},${row.logs.reward[i]}`)
      .join("\n") +
    "\n"
  );
}
