import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { failing, isEvaluationRun, percentile, summarise } from "./stats";
import type { EvaluationRun } from "./types";

const run: EvaluationRun = {
  id: "r1",
  name: "baseline",
  created_at: "2026-12-29T10:00:00Z",
  config: {},
  results: [
    { example_id: "q1", question: "What is RAG?", latency_ms: 100,
      metrics: [{ name: "hit_rate@3", value: 1 }, { name: "mrr", value: 1 }],
      retrieved_contexts: [{ chunk_id: "c2", document_id: "doc-b", text: "second", score: 0.5, rank: 2 },
                           { chunk_id: "c1", document_id: "doc-a", text: "first", score: 0.9, rank: 1 }] },
    { example_id: "q2", question: "What is MRR?", latency_ms: 300,
      metrics: [{ name: "hit_rate@3", value: 0 }, { name: "mrr", value: 0 }], retrieved_contexts: [] },
    { example_id: "q3", question: "What is recall?", latency_ms: 200,
      metrics: [{ name: "hit_rate@3", value: 1 }, { name: "mrr", value: 0.5 }], retrieved_contexts: [] },
  ],
};

describe("stats", () => {
  it("summarises each metric", () => {
    expect(summarise(run)).toEqual([
      { name: "hit_rate@3", mean: 2 / 3, min: 0, max: 1 },
      { name: "mrr", mean: 0.5, min: 0, max: 1 },
    ]);
  });

  it("finds failing examples below a threshold", () => {
    expect(failing(run, "mrr", 0.6).map((r) => r.example_id)).toEqual(["q2", "q3"]);
  });

  it("computes nearest-rank percentiles", () => {
    expect(percentile([100, 300, 200], 95)).toBe(300);
    expect(percentile([100, 300, 200], 50)).toBe(200);
    expect(percentile([], 95)).toBe(0);
  });

  it("validates run files", () => {
    expect(isEvaluationRun(run)).toBe(true);
    expect(isEvaluationRun({ name: "x" })).toBe(false);
    expect(isEvaluationRun(null)).toBe(false);
  });
});

describe("App", () => {
  it("shows summary cards", () => {
    render(<App initial={run} />);
    expect(within(screen.getByTestId("card-mrr")).getByText("0.500")).toBeInTheDocument();
    expect(within(screen.getByLabelText("summary")).getByText("300 ms")).toBeInTheDocument();
  });

  it("filters rows by threshold and sorts worst first", async () => {
    render(<App initial={run} />);
    const table = screen.getByRole("table");
    expect(screen.getByTestId("row-count")).toHaveTextContent("1 of 3");
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("What is MRR?");

    await userEvent.selectOptions(screen.getByRole("combobox"), "mrr");
    fireEvent.change(screen.getByLabelText("threshold"), { target: { value: "0.6" } });
    expect(screen.getByTestId("row-count")).toHaveTextContent("2 of 3");
  });

  it("opens retrieved contexts in rank order", async () => {
    render(<App initial={run} />);
    fireEvent.change(screen.getByLabelText("threshold"), { target: { value: "2" } });
    await userEvent.click(screen.getByText("What is RAG?"));
    const items = within(screen.getByLabelText("detail")).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("doc-a");
    expect(items[1]).toHaveTextContent("doc-b");
  });

  it("resets the filters when a run with other metrics is opened", async () => {
    render(<App initial={run} />);
    const other = { ...run, id: "r2", results: run.results.map((r) => ({ ...r, metrics: [{ name: "hit_rate@5", value: 1 }] })) };
    await userEvent.upload(screen.getByLabelText("run file"), new File([JSON.stringify(other)], "r2.json", { type: "application/json" }));
    expect(await screen.findByTestId("card-hit_rate@5")).toBeInTheDocument();
    expect(screen.getByTestId("row-count")).toHaveTextContent("0 of 3");
  });

  it("keeps sub-10 ms latencies readable", () => {
    render(<App initial={{ ...run, results: run.results.map((r) => ({ ...r, latency_ms: 0.442 })) }} />);
    expect(within(screen.getByLabelText("summary")).getByText("0.44 ms")).toBeInTheDocument();
  });

  it("rejects a file that is not a run", async () => {
    render(<App initial={run} />);
    const file = new File(['{"hello": 1}'], "bad.json", { type: "application/json" });
    await userEvent.upload(screen.getByLabelText("run file"), file);
    expect(await screen.findByRole("alert")).toHaveTextContent("Not a RAGEval run file.");
  });

  it("compares two runs and lists what got better, worse or stays wrong", async () => {
    const earlier: EvaluationRun = {
      ...run, id: "r0", name: "old model",
      results: run.results.map((r) => ({ ...r, metrics: [{ name: "hit_rate@3", value: r.example_id === "q3" ? 1 : 0 }] })),
    };
    const later = { ...run, results: run.results.map((r) => (r.example_id === "q3" ? { ...r, metrics: [{ name: "hit_rate@3", value: 0 }] } : r)) };
    render(<App initial={later} initialBefore={earlier} />);
    const area = within(screen.getByLabelText("comparison"));
    expect(area.getByRole("button", { name: "better (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(area.getByText("What is RAG?")).toBeInTheDocument();
    await userEvent.click(area.getByRole("button", { name: "worse (1)" }));
    expect(area.getByText("What is recall?")).toBeInTheDocument();
    await userEvent.click(area.getByRole("button", { name: "still wrong (1)" }));
    await userEvent.click(area.getByText("What is MRR?"));
    expect(area.getAllByLabelText("detail")).toHaveLength(2);
  });

  it("says so when two runs have nothing in common", () => {
    const other = { ...run, id: "x", results: run.results.map((r) => ({ ...r, example_id: `other-${r.example_id}` })) };
    render(<App initial={run} initialBefore={other} />);
    expect(screen.getByRole("alert")).toHaveTextContent("cannot be compared");
  });

  it("opening another run ends the comparison", async () => {
    render(<App initial={run} initialBefore={{ ...run, id: "r0" }} />);
    await userEvent.upload(screen.getByLabelText("run file"), new File([JSON.stringify({ ...run, id: "r9" })], "r9.json", { type: "application/json" }));
    await screen.findByText(/baseline ·/);
    expect(screen.queryByLabelText("comparison")).not.toBeInTheDocument();
  });
});
