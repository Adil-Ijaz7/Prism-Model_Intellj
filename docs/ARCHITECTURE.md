# AEXL MOL Architecture

## System Overview

```
┌────────────────────────────────────────────────────────────────────────────┐
│                              Client Layer                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │  REST API    │  │  YAML Config │  │  CLI (future)│  │  UI (future) │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘   │
└────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                            FastAPI Application                              │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                          API Routes (/api)                           │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌──────────────┐  │  │
│  │  │  /run   │ │ /judge  │ │/datasets│ │/experim.│ │ /leaderboard │  │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └──────────────┘  │  │
│  │  ┌─────────┐ ┌─────────┐                                            │  │
│  │  │/metrics │ │ /models │                                            │  │
│  │  └─────────┘ └─────────┘                                            │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                     │                                       │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         Service Layer                                │  │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │  │
│  │  │ EvaluationService│  │   JudgeService   │  │  DatasetService  │  │  │
│  │  │                  │  │                  │  │                  │  │  │
│  │  │ - Run experiments│  │ - LLM-as-Judge   │  │ - Ingest CSV     │  │  │
│  │  │ - Compare runs   │  │ - Score responses│  │ - Ingest JSONL   │  │  │
│  │  │ - Build leaderbd │  │ - Parse JSON     │  │ - Manage entries │  │  │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────┘  │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                     │                                       │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                      OpenRouter Service                              │  │
│  │  ┌──────────────────────────────────────────────────────────────┐  │  │
│  │  │ - Generate completions from any OpenRouter model              │  │  │
│  │  │ - Track tokens, latency, and cost                             │  │  │
│  │  │ - Handle rate limiting and retries                            │  │  │
│  │  └──────────────────────────────────────────────────────────────┘  │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                         Data Layer (PostgreSQL + pgvector)                  │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐                   │
│  │    Models     │  │   Datasets    │  │  Experiments  │                   │
│  │               │  │               │  │               │                   │
│  │ - name        │  │ - name        │  │ - name        │                   │
│  │ - model_id    │  │ - description │  │ - dataset_id  │                   │
│  │ - provider    │  │ - format      │  │ - judge_model │                   │
│  │ - cost_per_tok│  │ - entry_count │  │ - rubric      │                   │
│  │ - capabilities│  │               │  │ - weights     │                   │
│  └───────────────┘  └───────────────┘  └───────────────┘                   │
│                            │                    │                           │
│                            ▼                    ▼                           │
│  ┌───────────────────────────┐  ┌───────────────────────────────────────┐ │
│  │    Dataset Entries        │  │       Experiment Results              │ │
│  │                           │  │                                       │ │
│  │ - prompt                  │  │ - model_id          - final_score    │ │
│  │ - expected_output         │  │ - prompt            - latency_ms     │ │
│  │ - context                 │  │ - response          - cost_usd       │ │
│  │ - embedding (vector)      │  │ - score_breakdown   - tokens         │ │
│  │ - metadata                │  │ - judge_reasoning   - error          │ │
│  └───────────────────────────┘  └───────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                          External Services                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │                         OpenRouter API                               │  │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │  │
│  │  │ Claude Sonnet    │  │  MiMo v2 Flash   │  │  DeepSeek R1     │  │  │
│  │  │ (Judge)          │  │  (Free)          │  │  (Free)          │  │  │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────┘  │  │
│  │  ┌──────────────────┐  ┌──────────────────┐                        │  │
│  │  │ Llama 3.3 8B     │  │ Devstral Small   │                        │  │
│  │  │ (Free)           │  │ (Free)           │                        │  │
│  │  └──────────────────┘  └──────────────────┘                        │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### Evaluation Run Flow

```
1. Client Request
   │
   ▼
2. Create/Get Experiment
   │
   ▼
3. Load Prompts (from dataset or direct)
   │
   ▼
4. For each (model, prompt) pair:
   │
   ├──▶ 4a. Generate response via OpenRouter
   │         │
   │         ▼
   ├──▶ 4b. Judge response with LLM-as-Judge
   │         │
   │         ▼
   └──▶ 4c. Calculate scores and cost
             │
             ▼
5. Store ExperimentResult
   │
   ▼
6. Update experiment status
   │
   ▼
7. Return summary to client
```

### LLM-as-Judge Flow

```
1. Receive prompt + response + optional context
   │
   ▼
2. Build evaluation prompt with rubric
   │
   ▼
3. Call judge model (Claude Sonnet 4.5)
   │
   ▼
4. Parse JSON response with scores
   │
   ▼
5. Calculate weighted final score
   │
   ▼
6. Return score breakdown + reasoning
```

## Database Schema

### Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐
│     Models      │       │    Datasets     │
├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │
│ name            │       │ name            │
│ model_id        │       │ description     │
│ provider        │       │ format          │
│ cost_per_input  │       │ entry_count     │
│ cost_per_output │       │ metadata        │
│ is_free         │       │ created_at      │
│ is_judge_capable│       └────────┬────────┘
│ capabilities    │                │
└─────────────────┘                │ 1:N
                                   │
                    ┌──────────────▼──────────────┐
                    │      Dataset Entries        │
                    ├─────────────────────────────┤
                    │ id (PK)                     │
                    │ dataset_id (FK)             │
                    │ prompt                      │
                    │ expected_output             │
                    │ context                     │
                    │ embedding (vector)          │
                    │ metadata                    │
                    └─────────────────────────────┘

┌─────────────────────────────┐
│        Experiments          │
├─────────────────────────────┤
│ id (PK)                     │
│ name                        │
│ dataset_id (FK, nullable)   │
│ judge_model                 │
│ rubric                      │
│ scoring_weights             │
│ config_yaml                 │
│ status                      │
│ created_at                  │
│ started_at                  │
│ completed_at                │
└────────────┬────────────────┘
             │
             │ 1:N
             │
┌────────────▼────────────────┐
│    Experiment Results       │
├─────────────────────────────┤
│ id (PK)                     │
│ experiment_id (FK)          │
│ model_id                    │
│ prompt_id (FK, nullable)    │
│ prompt                      │
│ response                    │
│ latency_ms                  │
│ input_tokens                │
│ output_tokens               │
│ cost_usd                    │
│ correctness_score           │
│ relevance_score             │
│ coherence_score             │
│ faithfulness_score          │
│ safety_score                │
│ conciseness_score           │
│ final_score                 │
│ score_breakdown             │
│ judge_reasoning             │
│ error                       │
│ created_at                  │
└─────────────────────────────┘
```

## API Documentation

### Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/` | Health check |
| GET | `/api/health` | Health status |
| POST | `/api/run` | Run evaluation (async) |
| POST | `/api/run/sync` | Run evaluation (sync) |
| POST | `/api/judge` | Score single response |
| POST | `/api/judge/batch` | Score multiple responses |
| GET | `/api/datasets` | List datasets |
| POST | `/api/datasets` | Create dataset |
| GET | `/api/datasets/{id}` | Get dataset |
| POST | `/api/datasets/{id}/upload/csv` | Upload CSV |
| POST | `/api/datasets/{id}/upload/jsonl` | Upload JSONL |
| GET | `/api/experiments` | List experiments |
| POST | `/api/experiments` | Create experiment |
| GET | `/api/experiments/{id}` | Get experiment |
| GET | `/api/experiments/{id}/results` | Get results |
| POST | `/api/experiments/{id}/compare/{other}` | Compare experiments |
| GET | `/api/leaderboard` | Get model leaderboard |
| GET | `/api/metrics` | Get aggregated metrics |
| GET | `/api/metrics/cost` | Get cost breakdown |
| GET | `/api/metrics/latency` | Get latency breakdown |
| GET | `/api/models` | List models |
| POST | `/api/models` | Register model |
| POST | `/api/seed/models` | Seed default models |

## Performance Considerations

### Concurrency
- Default: 5 concurrent API calls per evaluation run
- Configurable via `max_concurrent` parameter
- Uses asyncio semaphore for rate limiting

### Cost Optimization
- Free models prioritized for non-critical evaluations
- Cost tracked per API call and aggregated
- Cost breakdown available via `/api/metrics/cost`

### Latency Optimization
- Async HTTP client (httpx) for non-blocking calls
- Connection pooling enabled
- Background task support for long-running evaluations

### Database
- Connection pooling with SQLAlchemy async
- pgvector for semantic similarity (future enhancement)
- Indexed columns for common queries

## Future Enhancements

1. **Web UI**: React dashboard for managing evaluations
2. **CLI Tool**: Command-line interface for local development
3. **Embeddings**: Semantic similarity search in datasets
4. **Streaming**: Real-time progress updates for long evaluations
5. **Webhooks**: Notifications on evaluation completion
6. **Custom Judges**: Support for non-OpenRouter judge models
