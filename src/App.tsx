import { useEffect, useMemo, useState } from "react";
import { Compare } from "./Compare";
import { failing, isEvaluationRun, metricNames, metricValue, percentile, summarise } from "./stats";
import type { EvaluationResult, EvaluationRun } from "./types";

const fmt = (v: number | undefined) => (v === undefined ? "–" : v.toFixed(3));
const ms = (v: number) => `${v.toFixed(v < 10 ? 2 : 0)} ms`;

export function SummaryCards({ run }: { run: EvaluationRun }) {
  const latencies = run.results.map((r) => r.latency_ms);
  return (
    <section className="cards" aria-label="summary">
      <div className="card"><span>Examples</span><strong>{run.results.length}</strong></div>
      {summarise(run).map((s) => (
        <div className="card" key={s.name} data-testid={`card-${s.name}`}>
          <span>{s.name}</span>
          <strong>{s.mean.toFixed(3)}</strong>
          <div className="bar"><div style={{ width: `${Math.round(s.mean * 100)}%` }} /></div>
          <small>min {s.min.toFixed(2)} · max {s.max.toFixed(2)}</small>
        </div>
      ))}
      <div className="card"><span>p95 latency</span><strong>{ms(percentile(latencies, 95))}</strong></div>
    </section>
  );
}

export function ResultsTable({ run, onSelect }: { run: EvaluationRun; onSelect: (r: EvaluationResult) => void }) {
  const names = metricNames(run);
  const [sortBy, setSortBy] = useState(names[0] ?? "");
  const [threshold, setThreshold] = useState(1);
  const rows = useMemo(() => {
    const base = sortBy ? failing(run, sortBy, threshold) : run.results;
    return [...base].sort((a, b) => (metricValue(a, sortBy) ?? 0) - (metricValue(b, sortBy) ?? 0));
  }, [run, sortBy, threshold]);

  return (
    <section aria-label="results">
      <div className="controls">
        <label>
          Metric{" "}
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            {names.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>
          Show below{" "}
          <input aria-label="threshold" type="number" min={0} max={1} step={0.1} value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))} />
        </label>
        <span data-testid="row-count">{rows.length} of {run.results.length}</span>
      </div>
      <table>
        <thead>
          <tr><th>Question</th>{names.map((n) => <th key={n}>{n}</th>)}<th>Latency</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.example_id} onClick={() => onSelect(r)} tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && onSelect(r)}>
              <td>{r.question}</td>
              {names.map((n) => <td key={n}>{fmt(metricValue(r, n))}</td>)}
              <td>{ms(r.latency_ms)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Detail({ result }: { result: EvaluationResult }) {
  return (
    <section className="detail" aria-label="detail">
      <h2>{result.question}</h2>
      <ol>
        {[...result.retrieved_contexts].sort((a, b) => a.rank - b.rank).map((c) => (
          <li key={c.chunk_id}>
            <code>{c.document_id}</code> · score {c.score.toFixed(3)}
            <p>{c.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

async function readRun(file: File): Promise<EvaluationRun> {
  const data: unknown = JSON.parse(await file.text());
  if (!isEvaluationRun(data)) throw new Error("not a run");
  return data;
}

const demo = (name: string): Promise<EvaluationRun> => fetch(`./${name}.json`).then((r) => r.json());

export default function App({ initial, initialBefore }: { initial?: EvaluationRun; initialBefore?: EvaluationRun }) {
  const [run, setRun] = useState<EvaluationRun | undefined>(initial);
  const [before, setBefore] = useState<EvaluationRun | undefined>(initialBefore);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<EvaluationResult>();

  useEffect(() => {
    if (initial) return;
    Promise.all([demo("minilm-run"), demo("sample-run")])
      .then(([after, first]) => {
        setRun(after);
        setBefore(first);
      })
      .catch(() => setError("Could not load the sample runs."));
  }, [initial]);

  async function open(file: File, use: (r: EvaluationRun) => void) {
    try {
      use(await readRun(file));
      setSelected(undefined);
      setError("");
    } catch {
      setError("Not a RAGEval run file.");
    }
  }

  return (
    <main>
      <header>
        <h1>RAGEval dashboard</h1>
        <div className="uploads">
          <label className="upload">
            Open run
            <input type="file" accept=".json" aria-label="run file"
              onChange={(e) => e.target.files?.[0] && open(e.target.files[0], (r) => { setRun(r); setBefore(undefined); })} />
          </label>
          <label className="upload">
            Compare with
            <input type="file" accept=".json" aria-label="earlier run file"
              onChange={(e) => e.target.files?.[0] && open(e.target.files[0], setBefore)} />
          </label>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      {run && (
        <>
          <p className="muted">{run.name} · {new Date(run.created_at).toLocaleString()}</p>
          {before && (
            <>
              <h2>
                Compared with {before.name} <button onClick={() => setBefore(undefined)}>Stop comparing</button>
              </h2>
              <Compare key={before.id + run.id} before={before} after={run} />
              <h2>{run.name} on its own</h2>
            </>
          )}
          <SummaryCards run={run} />
          <div className="split">
            {/* key: another run may have other metrics, so the filters start fresh */}
            <ResultsTable key={run.id} run={run} onSelect={setSelected} />
            {selected && <Detail result={selected} />}
          </div>
        </>
      )}
    </main>
  );
}
