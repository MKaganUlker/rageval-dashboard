# rageval-dashboard

[![ci](https://github.com/MKaganUlker/rageval-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/MKaganUlker/rageval-dashboard/actions/workflows/ci.yml) **[Live demo](https://mkaganulker.github.io/rageval-dashboard/)**

A React + TypeScript dashboard for evaluation runs produced by
[RAGEval](https://github.com/MKaganUlker/rageval). Open a run JSON and see where retrieval fails.

![Two runs on the same 100 questions side by side](docs/screenshot.png)

## Features

- **Two runs side by side**: every metric with its change, and the questions that got better, got worse or stay wrong. Open one to see
  what each run retrieved.
- **Summary cards**: mean / min / max for every metric in the run (hit rate, recall, MRR …) and p95 latency.
- **Failure-first table**: pick a metric and a threshold; only examples below it are shown, worst first.
- **Detail panel**: click a question to read its retrieved chunks in rank order with scores.
- **Open any run**: load a `run.json` saved by `EvaluationRun.save_json`; files that are not runs are rejected with a message.

## The runs in the demo

Real RAGEval runs, not made-up numbers: 100 questions from the SQuAD 1.1 dev set, searched in 500 of its paragraphs.

| | Right paragraph in the top 5 | MRR |
|---|---|---|
| Word hashing (baseline) | 39 of 100 | 0.27 |
| all-MiniLM-L6-v2, a small free model | 94 of 100 | 0.87 |

The model fixes 55 questions and breaks none. The 6 that stay wrong are one click away, and that is where the next
improvement has to come from. The runs are produced by
[RAGEval's benchmark workflow](https://github.com/MKaganUlker/rageval/actions/workflows/benchmark.yml).

Data: [SQuAD](https://rajpurkar.github.io/SQuAD-explorer/) by Rajpurkar et al., CC BY-SA 4.0; the
paragraphs inside `public/*.json` stay under that license.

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
