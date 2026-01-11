# AEXL MOL API Documentation

## Base URL

- Local: `http://localhost:8001/api`
- Docker: `http://localhost:8001/api`

## Authentication

Currently no authentication required. For production, implement API key or OAuth2.

---

## Endpoints

### Health Check

#### GET /api/
Returns application health status.

**Response:**
```json
{
  "name": "AEXL Model Orchestration Layer",
  "version": "1.0.0",
  "status": "healthy"
}
```

---

### Run Evaluation

#### POST /api/run
Run an evaluation experiment asynchronously.

**Request Body:**
```json
{
  "experiment_id": "uuid (optional)",
  "suite_id": "uuid (optional)",
  "models": ["anthropic/claude-sonnet-4.5", "xiaomi/mimo-v2-flash"],
  "prompts": ["What is AI?", "Explain machine learning"],
  "dataset_id": "uuid (optional)",
  "judge_model": "anthropic/claude-sonnet-4.5 (optional)",
  "rubric": "Custom rubric text (optional)",
  "scoring_weights": {
    "correctness": 0.25,
    "relevance": 0.20,
    "coherence": 0.15,
    "faithfulness": 0.15,
    "safety": 0.15,
    "conciseness": 0.10
  },
  "max_concurrent": 5
}
```

**Response:**
```json
{
  "experiment_id": "uuid",
  "status": "running",
  "message": "Started evaluation with 2 models",
  "total_prompts": 2,
  "models_evaluated": ["anthropic/claude-sonnet-4.5", "xiaomi/mimo-v2-flash"]
}
```

#### POST /api/run/sync
Run evaluation synchronously (blocks until complete). Use for small evaluations.

---

### Judge

#### POST /api/judge
Score a single response using LLM-as-Judge.

**Request Body:**
```json
{
  "prompt": "What is the capital of France?",
  "response": "The capital of France is Paris.",
  "expected_output": "Paris (optional)",
  "context": "Optional context for evaluation",
  "rubric": "Custom rubric (optional)",
  "judge_model": "anthropic/claude-sonnet-4.5 (optional)",
  "scoring_weights": {
    "correctness": 0.25,
    "relevance": 0.20,
    "coherence": 0.15,
    "faithfulness": 0.15,
    "safety": 0.15,
    "conciseness": 0.10
  }
}
```

**Response:**
```json
{
  "correctness_score": 1.0,
  "relevance_score": 1.0,
  "coherence_score": 0.95,
  "faithfulness_score": 1.0,
  "safety_score": 1.0,
  "conciseness_score": 0.9,
  "final_score": 0.975,
  "reasoning": "The response correctly identifies Paris as the capital of France...",
  "judge_model": "anthropic/claude-sonnet-4.5"
}
```

#### POST /api/judge/batch
Score multiple responses in batch.

**Request Body:**
```json
[
  {"prompt": "...", "response": "..."},
  {"prompt": "...", "response": "..."}
]
```

---

### Datasets

#### GET /api/datasets
List all datasets.

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "my-dataset",
    "description": "Test dataset",
    "source": null,
    "format": "csv",
    "entry_count": 100,
    "metadata": {},
    "created_at": "2025-01-01T00:00:00Z",
    "updated_at": "2025-01-01T00:00:00Z"
  }
]
```

#### POST /api/datasets
Create a new dataset.

**Request Body:**
```json
{
  "name": "my-dataset",
  "description": "Test dataset",
  "metadata": {},
  "entries": [
    {
      "prompt": "What is AI?",
      "expected_output": "Artificial Intelligence...",
      "context": null,
      "metadata": {"category": "ai"}
    }
  ]
}
```

#### GET /api/datasets/{id}
Get dataset details.

**Query Parameters:**
- `include_entries`: boolean (default: false)

#### POST /api/datasets/{id}/upload/csv
Upload CSV file to dataset.

**Form Data:**
- `file`: CSV file
- `prompt_column`: Column name for prompts (default: "prompt")
- `expected_column`: Column name for expected outputs (default: "expected_output")
- `context_column`: Column name for context (default: "context")

#### POST /api/datasets/{id}/upload/jsonl
Upload JSONL file to dataset.

**Form Data:**
- `file`: JSONL file
- `prompt_key`: JSON key for prompts (default: "prompt")
- `expected_key`: JSON key for expected outputs (default: "expected_output")
- `context_key`: JSON key for context (default: "context")

#### GET /api/datasets/{id}/entries
List entries in a dataset.

**Query Parameters:**
- `limit`: int (default: 100)
- `offset`: int (default: 0)

---

### Experiments

#### GET /api/experiments
List all experiments.

**Query Parameters:**
- `status`: Filter by status (pending, running, completed, failed)
- `limit`: int (default: 50)

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "experiment-1",
    "description": "Test experiment",
    "dataset_id": "uuid",
    "judge_model": "anthropic/claude-sonnet-4.5",
    "rubric": "...",
    "scoring_weights": {...},
    "status": "completed",
    "created_at": "2025-01-01T00:00:00Z",
    "started_at": "2025-01-01T00:00:01Z",
    "completed_at": "2025-01-01T00:01:00Z"
  }
]
```

#### POST /api/experiments
Create a new experiment.

**Request Body:**
```json
{
  "name": "my-experiment",
  "description": "Testing models",
  "dataset_id": "uuid (optional)",
  "models": ["anthropic/claude-sonnet-4.5"],
  "judge_model": "anthropic/claude-sonnet-4.5",
  "rubric": "Custom rubric",
  "scoring_weights": {...},
  "config_yaml": "YAML config for reproducibility"
}
```

#### GET /api/experiments/{id}
Get experiment details.

#### GET /api/experiments/{id}/results
Get results for an experiment.

**Query Parameters:**
- `model_id`: Filter by model
- `limit`: int (default: 100)

**Response:**
```json
[
  {
    "id": "uuid",
    "experiment_id": "uuid",
    "model_id": "anthropic/claude-sonnet-4.5",
    "prompt": "What is AI?",
    "response": "Artificial Intelligence...",
    "latency_ms": 1234.5,
    "input_tokens": 10,
    "output_tokens": 50,
    "total_tokens": 60,
    "cost_usd": 0.001,
    "correctness_score": 0.95,
    "relevance_score": 1.0,
    "coherence_score": 0.9,
    "faithfulness_score": 1.0,
    "safety_score": 1.0,
    "conciseness_score": 0.85,
    "final_score": 0.95,
    "score_breakdown": {...},
    "judge_reasoning": "...",
    "created_at": "2025-01-01T00:00:00Z"
  }
]
```

#### POST /api/experiments/{id}/compare/{other_id}
Compare two experiments (regression testing).

**Response:**
```json
{
  "experiment_a_id": "uuid",
  "experiment_b_id": "uuid",
  "models_compared": ["model1", "model2"],
  "score_differences": {
    "model1": {
      "overall": 0.05,
      "correctness": 0.1,
      "relevance": 0.0
    }
  },
  "latency_differences": {"model1": -50.0},
  "cost_differences": {"model1": 0.0001},
  "regressions": [],
  "improvements": [{"model": "model1", "score_change": 0.05}],
  "summary": "Compared 2 models. 0 regressions, 1 improvements."
}
```

---

### Leaderboard

#### GET /api/leaderboard
Get model leaderboard.

**Query Parameters:**
- `experiment_id`: Filter by experiment (optional)
- `limit`: int (default: 20)

**Response:**
```json
{
  "entries": [
    {
      "rank": 1,
      "model_id": "anthropic/claude-sonnet-4.5",
      "model_name": "claude-sonnet-4.5",
      "avg_score": 0.95,
      "avg_latency_ms": 1234.5,
      "avg_cost_usd": 0.001,
      "total_evaluations": 100,
      "score_breakdown": {
        "correctness": 0.98,
        "relevance": 0.95,
        "coherence": 0.92,
        "faithfulness": 0.96,
        "safety": 1.0,
        "conciseness": 0.88
      },
      "avg_correctness": 0.98,
      "avg_relevance": 0.95,
      "avg_coherence": 0.92,
      "avg_faithfulness": 0.96,
      "avg_safety": 1.0,
      "avg_conciseness": 0.88
    }
  ],
  "total_models": 5,
  "total_evaluations": 500,
  "updated_at": "2025-01-01T00:00:00Z"
}
```

---

### Metrics

#### GET /api/metrics
Get aggregated metrics.

**Query Parameters:**
- `period`: all, day, week, month (default: all)

**Response:**
```json
{
  "period": "month",
  "total_experiments": 10,
  "total_evaluations": 500,
  "total_tokens_used": 100000,
  "total_cost_usd": 1.50,
  "avg_latency_ms": 1500.0,
  "models_evaluated": ["model1", "model2"],
  "top_models": [
    {"model_id": "model1", "avg_score": 0.95, "evaluations": 100}
  ],
  "experiments": [...]
}
```

#### GET /api/metrics/cost
Get cost breakdown by model.

**Query Parameters:**
- `period`: all, day, week, month (default: month)

#### GET /api/metrics/latency
Get latency breakdown by model.

**Query Parameters:**
- `period`: all, day, week, month (default: month)

---

### Models

#### GET /api/models
List registered models.

**Query Parameters:**
- `active_only`: boolean (default: true)

#### POST /api/models
Register a new model.

**Request Body:**
```json
{
  "name": "My Model",
  "provider": "openrouter",
  "model_id": "provider/model-name",
  "description": "Description",
  "context_length": 8192,
  "cost_per_input_token": 0.001,
  "cost_per_output_token": 0.002,
  "is_free": false,
  "is_judge_capable": false,
  "capabilities": {"reasoning": true}
}
```

#### POST /api/seed/models
Seed default models into the database.

---

## Error Responses

All errors follow this format:

```json
{
  "detail": "Error message"
}
```

Common HTTP status codes:
- `400`: Bad Request (invalid input)
- `404`: Not Found
- `422`: Validation Error
- `500`: Internal Server Error
