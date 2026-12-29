import type { EvaluationResult, EvaluationRun } from "./types";

export interface MetricSummary {
  name: string;
  mean: number;
  min: number;
  max: number;
}

/** Metric names in the order they first appear in the run. */
export function metricNames(run: EvaluationRun): string[] {
  const seen: string[] = [];
  for (const r of run.results) for (const m of r.metrics) if (!seen.includes(m.name)) seen.push(m.name);
  return seen;
}

export function metricValue(result: EvaluationResult, name: string): number | undefined {
  return result.metrics.find((m) => m.name === name)?.value;
}

/** Mean/min/max per metric, ignoring examples that lack the metric. */
export function summarise(run: EvaluationRun): MetricSummary[] {
  return metricNames(run).map((name) => {
    const values = run.results.map((r) => metricValue(r, name)).filter((v): v is number => v !== undefined);
    const total = values.reduce((a, b) => a + b, 0);
    return {
      name,
      mean: values.length ? total / values.length : 0,
      min: values.length ? Math.min(...values) : 0,
      max: values.length ? Math.max(...values) : 0,
    };
  });
}

export function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

/** Examples where the given metric is below the threshold: the ones worth reading first. */
export function failing(run: EvaluationRun, metric: string, threshold: number): EvaluationResult[] {
  return run.results.filter((r) => (metricValue(r, metric) ?? 0) < threshold);
}

export function isEvaluationRun(x: unknown): x is EvaluationRun {
  const o = x as EvaluationRun;
  return !!o && typeof o.name === "string" && Array.isArray(o.results) &&
    o.results.every((r) => typeof r.example_id === "string" && Array.isArray(r.metrics));
}

export interface Pair {
  id: string;
  question: string;
  before: EvaluationResult;
  after: EvaluationResult;
  change: number;
}

/** The questions both runs answered, with the change of one metric. Runs on different data share none. */
export function pairs(before: EvaluationRun, after: EvaluationRun, metric: string): Pair[] {
  const old = new Map(before.results.map((r) => [r.example_id, r]));
  return after.results.flatMap((r) => {
    const b = old.get(r.example_id);
    if (!b || b.question !== r.question) return [];
    return [{ id: r.example_id, question: r.question, before: b, after: r, change: (metricValue(r, metric) ?? 0) - (metricValue(b, metric) ?? 0) }];
  });
}
