import { useState } from "react";
import { Detail } from "./App";
import { metricNames, metricValue, pairs, summarise } from "./stats";
import type { EvaluationRun } from "./types";

type View = "better" | "worse" | "still wrong";

const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(3)}`;

/** Two runs over the same questions: what got better, what got worse and what neither solves. */
export function Compare({ before, after }: { before: EvaluationRun; after: EvaluationRun }) {
  const shared = metricNames(after).filter((n) => metricNames(before).includes(n));
  const [metric, setMetric] = useState(shared[0] ?? "");
  const [view, setView] = useState<View>("better");
  const [openId, setOpenId] = useState<string>();

  const all = pairs(before, after, metric);
  if (!shared.length || !all.length) {
    return <p role="alert">These runs have no question and metric in common, so they cannot be compared.</p>;
  }
  const groups: Record<View, typeof all> = {
    better: all.filter((p) => p.change > 0),
    worse: all.filter((p) => p.change < 0),
    "still wrong": all.filter((p) => p.change === 0 && (metricValue(p.after, metric) ?? 0) === 0),
  };
  const old = new Map(summarise(before).map((s) => [s.name, s.mean]));
  const open = all.find((p) => p.id === openId);

  return (
    <section aria-label="comparison">
      <table className="metrics">
        <thead>
          <tr><th>Metric</th><th>{before.name}</th><th>{after.name}</th><th>Change</th></tr>
        </thead>
        <tbody>
          {summarise(after).filter((s) => shared.includes(s.name)).map((s) => (
            <tr key={s.name}>
              <th scope="row">{s.name}</th>
              <td>{old.get(s.name)!.toFixed(3)}</td>
              <td>{s.mean.toFixed(3)}</td>
              <td>{signed(s.mean - old.get(s.name)!)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="controls">
        <label>
          Metric{" "}
          <select value={metric} onChange={(e) => { setMetric(e.target.value); setOpenId(undefined); }}>
            {shared.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <div role="group" aria-label="questions">
          {(Object.keys(groups) as View[]).map((v) => (
            <button key={v} aria-pressed={v === view} onClick={() => { setView(v); setOpenId(undefined); }}>
              {v} ({groups[v].length})
            </button>
          ))}
        </div>
      </div>
      <ul className="questions">
        {groups[view].map((p) => (
          <li key={p.id}>
            <button aria-expanded={p.id === openId} onClick={() => setOpenId(p.id === openId ? undefined : p.id)}>
              {p.question}
            </button>
            {open?.id === p.id && (
              <div className="pair">
                <div><h3>{before.name}</h3><Detail result={open.before} /></div>
                <div><h3>{after.name}</h3><Detail result={open.after} /></div>
              </div>
            )}
          </li>
        ))}
        {!groups[view].length && <li>None.</li>}
      </ul>
    </section>
  );
}
