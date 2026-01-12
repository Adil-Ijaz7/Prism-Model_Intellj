# PRISM - Model Intelligence Platform

## Original Problem Statement
Build a full AI engineering backend for evaluating and comparing LLM models using judge models, datasets, and metrics, with a modern web dashboard frontend.

## User Choices
- **Database**: PostgreSQL + pgvector (not MongoDB)
- **API Provider**: OpenRouter with user's API key
- **Default Judge**: DeepSeek R1 (free) - configurable
- **Deployment**: Docker + docker-compose
- **Initial Models**: DeepSeek R1, Claude Sonnet 4.5, Mistral Small 3.1, Google Gemma 3 4B
- **App Branding**: PRISM - Model Intelligence Platform

## User Personas
1. **ML Engineers**: Running model evaluations and benchmarks
2. **AI Researchers**: Comparing model performance across tasks
3. **DevOps**: Deploying and monitoring the evaluation infrastructure

## Core Requirements (Static)
- FastAPI backend with Python
- PostgreSQL with pgvector for embeddings
- OpenRouter API for model execution
- LLM-as-Judge scoring with 6 dimensions
- Dataset ingestion (CSV, JSONL)
- Experiment tracking with YAML configs
- Leaderboard and metrics endpoints
- Docker deployment
- Modern React dashboard with dark theme

## Architecture
```
Client → React Dashboard → FastAPI (21 endpoints) → Services → OpenRouter API
                                                        ↓
                                                PostgreSQL + pgvector
```

## What's Been Implemented

### Backend (2026-01-11)
- [x] FastAPI application with 21 API endpoints
- [x] Database models (Models, Datasets, Experiments, Results)
- [x] OpenRouter service for model execution
- [x] LLM-as-Judge service with customizable rubric
- [x] Evaluation service for running experiments
- [x] Dataset service for CSV/JSONL ingestion
- [x] All REST endpoints: /run, /judge, /datasets, /experiments, /leaderboard, /metrics, /models
- [x] Docker + docker-compose configuration
- [x] YAML evaluation suite configuration
- [x] Example datasets (CSV, JSONL)
- [x] Documentation (README, ARCHITECTURE, API)
- [x] Graceful error handling when DB unavailable

### Frontend Dashboard (2026-01-11 - 2026-01-12)
- [x] React + Tailwind CSS dashboard
- [x] React Query for data fetching and caching
- [x] 7 pages: Dashboard, Datasets, Models, Evaluation Suites, Experiments, Leaderboard, Settings
- [x] Sidebar navigation with collapse functionality
- [x] API status indicator in header

### UI Redesign (2026-01-12) ✅
- [x] App renamed to "PRISM - Model Intelligence Platform"
- [x] Modern teal/purple gradient dark theme
- [x] Glass-morphism card effects with subtle borders
- [x] Consistent button styling (teal gradients)
- [x] Custom scrollbar styling
- [x] Gradient text effects for emphasis
- [x] Hover animations and transitions
- [x] Settings page scroll fix (all content accessible)
- [x] All 7 pages updated with new design system

## API Endpoints (21 total)
| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/ | GET | Health check |
| /api/health | GET | Status check |
| /api/run | POST | Run evaluation (async) |
| /api/run/sync | POST | Run evaluation (sync) |
| /api/judge | POST | Score single response |
| /api/judge/batch | POST | Score multiple responses |
| /api/datasets | GET/POST | List/Create datasets |
| /api/datasets/{id} | GET | Get dataset |
| /api/datasets/{id}/upload/csv | POST | Upload CSV |
| /api/datasets/{id}/upload/jsonl | POST | Upload JSONL |
| /api/experiments | GET/POST | List/Create experiments |
| /api/experiments/{id}/results | GET | Get results |
| /api/experiments/{id}/compare/{other} | POST | Compare experiments |
| /api/leaderboard | GET | Model rankings |
| /api/metrics | GET | Aggregated metrics |
| /api/metrics/cost | GET | Cost breakdown |
| /api/metrics/latency | GET | Latency breakdown |
| /api/models | GET/POST | List/Register models |
| /api/seed/models | POST | Seed default models |

## Testing Results (2026-01-12)
- Backend: 7/7 tests passed (100%)
- Frontend: All pages load correctly
- Navigation: 7/7 sidebar links working
- Settings scroll: Fixed - all sections accessible
- Design consistency: All pages using teal/purple theme

## Prioritized Backlog

### P0 - Critical
- None (core functionality complete)

### P1 - High Priority
- [ ] Full CRUD for Evaluation Suites on frontend
- [ ] Add PostgreSQL service to Emergent environment
- [ ] Implement streaming progress updates for long evaluations
- [ ] Add retry logic with exponential backoff for API calls
- [ ] Advanced charts for comparing experiments

### P2 - Medium Priority
- [ ] Real-time evaluation progress tracking (WebSockets)
- [ ] CLI tool for local development
- [ ] Semantic similarity search using pgvector embeddings
- [ ] Webhook notifications on evaluation completion
- [ ] Custom (non-OpenRouter) judge model support

### P3 - Nice to Have
- [ ] A/B testing capabilities
- [ ] Prompt versioning
- [ ] Multi-tenant support
- [ ] Export to MLflow/Weights & Biases

## Next Tasks
1. Deploy with `docker-compose up -d` to start PostgreSQL
2. Seed models with `POST /api/seed/models`
3. Create a dataset with prompts
4. Run first evaluation with `/api/run`
5. View results on `/api/leaderboard`

## Tech Stack
### Backend
- Python 3.11+
- FastAPI
- PostgreSQL + pgvector
- SQLAlchemy (async)
- OpenRouter API

### Frontend
- React 18 with React Router
- React Query (@tanstack/react-query)
- Tailwind CSS + shadcn/ui components
- Recharts for visualizations
- Axios for API calls

## Key Files
- `/app/backend/server.py` - Main FastAPI application
- `/app/frontend/src/App.js` - React router and layout
- `/app/frontend/src/index.css` - Global theme styles
- `/app/docker-compose.yml` - Docker deployment config
