"""Writes public/sample-run.json: a synthetic run in RAGEval's EvaluationRun format, for the demo page."""
import json, random
rng = random.Random(7)
topics = ["chunk size", "embedding model", "re-ranking", "hybrid search", "top-k", "metadata filters",
          "query rewriting", "MRR", "recall@k", "precision@k", "hit rate", "context window"]
results = []
for i, t in enumerate(topics):
    hit = 1.0 if rng.random() > 0.25 else 0.0
    first = rng.choice([1, 2, 3]) if hit else None
    ctx = [{"chunk_id": f"c{i}-{r}", "document_id": f"doc-{rng.randint(1, 20):02d}", "text": f"Passage {r} about {t}.",
            "score": round(0.95 - 0.1 * r - rng.random() * 0.05, 3), "rank": r, "metadata": {}} for r in (1, 2, 3)]
    results.append({"example_id": f"q{i+1}", "question": f"How does {t} affect retrieval quality?",
                    "retrieved_contexts": ctx, "generated_answer": None, "latency_ms": round(rng.uniform(40, 400), 1),
                    "created_at": "2026-12-29T10:00:00Z",
                    "metrics": [{"name": "hit_rate@3", "value": hit, "passed": None, "metadata": {}},
                                {"name": "recall@3", "value": round(hit * rng.uniform(0.5, 1), 3), "passed": None, "metadata": {}},
                                {"name": "mrr", "value": round(1 / first, 3) if first else 0.0, "passed": None, "metadata": {}}]})
run = {"id": "sample", "name": "sample run (synthetic)", "results": results, "config": {"top_k": 3}, "created_at": "2026-12-29T10:00:00Z"}
json.dump(run, open("public/sample-run.json", "w"), indent=2)
print(len(results), "examples")
