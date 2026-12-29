# rageval-dashboard

[![ci](https://github.com/MKaganUlker/rageval-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/MKaganUlker/rageval-dashboard/actions/workflows/ci.yml) **[Live demo](https://mkaganulker.github.io/rageval-dashboard/)**

A React + TypeScript dashboard for evaluation runs produced by
[RAGEval](https://github.com/MKaganUlker/rageval). Open a run JSON and see where retrieval fails.

![Dashboard showing a run on SQuAD questions](docs/screenshot.png)

## Features

- **Summary cards**: mean / min / max for every metric in the run (hit rate, recall, MRR …) and p95 latency.
- **Failure-first table**: pick a metric and a threshold; only examples below it are shown, worst first.
- **Detail panel**: click a question to read its retrieved chunks in rank order with scores.
- **Open any run**: load a `run.json` saved by `EvaluationRun.save_json`; files that are not runs are rejected with a message.

## The run in the demo

A real RAGEval run, not made-up numbers: 100 questions from the SQuAD 1.1 dev set, searched in a
collection of 500 of its paragraphs (`scripts/make_squad_dataset.py`, fixed seed). RAGEval's
offline baseline, which only hashes words, finds the right paragraph in its top 5 for **39 of 100**
questions (MRR 0.27). The failures are the interesting part: with no idea of meaning or word
importance, it prefers paragraphs that share common words with the question.

Data: [SQuAD](https://rajpurkar.github.io/SQuAD-explorer/) by Rajpurkar et al., CC BY-SA 4.0; the
paragraphs inside `public/sample-run.json` stay under that license.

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
