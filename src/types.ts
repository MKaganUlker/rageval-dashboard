// Mirrors the EvaluationRun JSON written by RAGEval (rageval.core.schema).

export interface RetrievedContext {
  chunk_id: string;
  document_id: string;
  text: string;
  score: number;
  rank: number;
}

export interface MetricResult {
  name: string;
  value: number;
  passed?: boolean | null;
}

export interface EvaluationResult {
  example_id: string;
  question: string;
  retrieved_contexts: RetrievedContext[];
  metrics: MetricResult[];
  latency_ms: number;
}

export interface EvaluationRun {
  id: string;
  name: string;
  results: EvaluationResult[];
  config: Record<string, unknown>;
  created_at: string;
}
