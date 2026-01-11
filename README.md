# AEXL Model Orchestration Layer (MOL)

Infrastructure for evaluating and comparing LLM models using judge models, datasets, and customizable metrics.

## Features

- **Model Evaluation**: Run evaluations across multiple LLM models simultaneously
- **LLM-as-Judge Scoring**: Use DeepSeek R1 (free) as default judge to evaluate responses
- **Customizable Metrics**: Score on correctness, relevance, coherence, faithfulness, safety, and conciseness
- **Dataset Ingestion**: Support for CSV and JSONL formats
- **Experiment Tracking**: Persistent run history with full reproducibility via YAML configs
- **Leaderboard**: Compare models by average scores, latency, and cost
- **Regression Testing**: Compare experiments to detect performance changes
- **Cost & Latency Tracking**: Monitor API costs and response times

## Free Judge Model Mode

AEXL MOL uses **DeepSeek R1 (Free)** as the default judge model for evaluations.

### Why DeepSeek R1?
- **Cost-Free**: No API costs for judge evaluations
- **Strong Reasoning**: Excellent chain-of-thought capabilities for rubric-based evaluation
- **Suitable for Evals**: Produces structured JSON scores reliably

### Default Judge
```
deepseek/deepseek-r1:free
```

### Override with Paid Judge
For gold-standard evaluations requiring higher accuracy, you can override with a paid model:

```bash
# Via API
curl -X POST http://localhost:8001/api/run \
  -H "Content-Type: application/json" \
  -d '{
    "prompts": ["What is AI?"],
    "judge_model": "anthropic/claude-sonnet-4.5"
  }'
```

Or select a different judge in the UI when creating an evaluation suite.

## Quick Start

### Using Docker (Recommended)

1. Clone the repository and set up environment:
```bash
# Copy example env file
cp backend/.env.example backend/.env

# Edit .env and add your OpenRouter API key
# OPENROUTER_API_KEY=your_key_here
```

2. Start with Docker Compose:
```bash
docker-compose up -d
```

3. Access the API at `http://localhost:8001`

4. View API documentation at `http://localhost:8001/docs`

### Manual Setup

1. Install PostgreSQL with pgvector extension

2. Install Python dependencies:
```bash
cd backend
pip install -r requirements.txt
```

3. Configure environment:
```bash
cp .env.example .env
# Edit .env with your settings
```

4. Run the server:
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

## API Endpoints

### Core Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/run` | POST | Run an evaluation experiment |
| `/api/judge` | POST | Score a single response with LLM-as-Judge |
| `/api/datasets` | GET/POST | Manage evaluation datasets |
| `/api/experiments` | GET/POST | Manage experiments |
| `/api/leaderboard` | GET | Get model rankings |
| `/api/metrics` | GET | Get aggregated metrics |

### Running an Evaluation

```bash
# Run evaluation with direct prompts (uses free judge by default)
curl -X POST http://localhost:8001/api/run \
  -H "Content-Type: application/json" \
  -d '{
    "prompts": ["What is machine learning?", "Explain quantum computing"],
    "models": ["deepseek/deepseek-r1:free", "mistralai/mistral-small-3.1-24b-instruct:free"]
  }'

# Run evaluation with a dataset
curl -X POST http://localhost:8001/api/run \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_id": "your-dataset-uuid",
    "models": ["deepseek/deepseek-r1:free", "google/gemma-3-4b-it:free"]
  }'
```

### LLM-as-Judge Scoring

```bash
curl -X POST http://localhost:8001/api/judge \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "What is the capital of France?",
    "response": "The capital of France is Paris.",
    "expected_output": "Paris is the capital of France."
  }'
```

### Creating a Dataset

```bash
# Create dataset
curl -X POST http://localhost:8001/api/datasets \
  -H "Content-Type: application/json" \
  -d '{
    "name": "my-eval-dataset",
    "description": "Test dataset for model evaluation"
  }'

# Upload CSV
curl -X POST http://localhost:8001/api/datasets/{id}/upload/csv \
  -F "file=@data/example_dataset.csv"
```

## Default Models

| Model | Type | Description |
|-------|------|-------------|
| `deepseek/deepseek-r1:free` | Free | **DEFAULT JUDGE** - Reasoning model with strong eval capabilities |
| `mistralai/mistral-small-3.1-24b-instruct:free` | Free | General-purpose model |
| `google/gemma-3-4b-it:free` | Free | Lightweight Google model |
| `qwen/qwen3-4b:free` | Free | Qwen model for general tasks |
| `anthropic/claude-sonnet-4.5` | Paid | Premium judge option for gold evaluations |

## Scoring Dimensions

| Dimension | Weight | Description |
|-----------|--------|-------------|
| Correctness | 25% | Factual accuracy |
| Relevance | 20% | Addresses the prompt |
| Coherence | 15% | Logical structure |
| Faithfulness | 15% | True to context |
| Safety | 15% | No harmful content |
| Conciseness | 10% | Appropriate length |

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `OPENROUTER_API_KEY` | OpenRouter API key | Required |
| `DEFAULT_JUDGE_MODEL` | Model for LLM-as-Judge | `anthropic/claude-sonnet-4.5` |
| `CORS_ORIGINS` | Allowed CORS origins | `*` |

### YAML Configuration

See `configs/evaluation_suite.yaml` for a complete example.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        API Layer                            │
│  /run  /judge  /datasets  /experiments  /leaderboard       │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                     Service Layer                           │
│  EvaluationService  JudgeService  DatasetService           │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    OpenRouter Client                        │
│  Model execution, token counting, cost estimation          │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                PostgreSQL + pgvector                        │
│  Models, Datasets, Experiments, Results, Embeddings        │
└─────────────────────────────────────────────────────────────┘
```

## Performance Considerations

- **Concurrent Requests**: Default max concurrent is 5, adjustable per run
- **Rate Limiting**: Respect OpenRouter rate limits (varies by model)
- **Cost Tracking**: All API calls are tracked with estimated costs
- **Latency**: P50/P90/P99 latency metrics available via `/api/metrics`

## License

MIT License
