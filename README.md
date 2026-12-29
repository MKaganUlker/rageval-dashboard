# rageval-dashboard

A React + TypeScript dashboard for evaluation runs produced by
[RAGEval](https://github.com/MKaganUlker/rageval). Open a run JSON and see where retrieval fails.

## Features

- **Summary cards**: mean / min / max for every metric in the run (hit rate, recall, MRR …) and p95 latency.
- **Failure-first table**: pick a metric and a threshold; only examples below it are shown, worst first.
- **Detail panel**: click a question to read its retrieved chunks in rank order with scores.
- **Open any run**: load a `run.json` saved by `EvaluationRun.save_json`; files that are not runs are rejected with a message.
- Ships with a synthetic sample run (`public/sample-run.json`, made by `scripts/make_sample.py`).

## Stack

React 18, TypeScript (strict), Vite, Vitest + Testing Library. No UI or chart library: the
bars are plain CSS.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

CI (GitHub Actions) type-checks, tests and builds on every push, and publishes the build
to GitHub Pages from `main`. Everything used is free.

## How it was built

Written with AI coding agents (Claude Code).
