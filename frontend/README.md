# AEXL MOL Frontend

Professional dark-mode dashboard for the Model Orchestration Layer.

## Quick Start

```bash
# Install dependencies
yarn install

# Set up environment
cp .env.example .env
# Edit .env if your backend is not at localhost:8001

# Run development server
yarn start
```

Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `REACT_APP_BACKEND_URL` | `http://localhost:8001` | Backend API URL |

## Pages

- **Dashboard** - Overview with stats and recent experiments
- **Datasets** - Upload CSV/JSONL evaluation data
- **Models** - Manage LLM models for evaluation
- **Evaluation Suites** - Configure and run experiments
- **Experiments** - View results with charts and scores
- **Leaderboard** - Model rankings by performance
- **Settings** - API configuration

## Tech Stack

- React 18 + React Router
- React Query for data fetching
- Tailwind CSS + shadcn/ui
- Recharts for visualizations

## Build for Production

```bash
yarn build
```

Output in `build/` folder.
