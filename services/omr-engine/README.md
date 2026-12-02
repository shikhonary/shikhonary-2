# Shikhonary OMR Engine

FastAPI + OpenCV microservice for high-accuracy (`>= 99%`) OMR sheet scanning.

## Local Setup & Benchmark

```bash
cd services/omr-engine
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

# Run pytest integration suite
pytest -v

# Run 120-sheet accuracy benchmark (asserts >= 99.0% accuracy)
python -m tests.benchmark

# Start dev server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Hostinger VPS Deployment (Docker Compose / Coolify)

### 1. Required Environment Variables
Set on **`tenant`**:
- `OMR_ENGINE_URL=http://omr-engine:8000` (private Docker/Coolify network URL)
- `OMR_ENGINE_API_KEY=<strong-random-secret>`

Set on **`omr-engine`**:
- `OMR_ENGINE_API_KEY=<same-strong-random-secret>`
- `OMR_WORKERS=2` (for 2–4 vCPU VPS; set `1` on 1 vCPU)
- `PDF_RENDER_DPI=250`

### 2. Deploy via Docker Compose
From the repository root:
```bash
docker compose -f docker-compose.omr.yml up -d --build
```

### 3. Verify Accuracy Benchmark Inside Docker
```bash
docker compose -f docker-compose.omr.yml exec omr-engine pytest -v
docker compose -f docker-compose.omr.yml exec omr-engine python -m tests.benchmark
```

### 4. Push Tenant Database Schema
Before using `/omr-verifier` in production, apply the updated tenant Prisma schema:
```bash
pnpm --filter @workspace/db tenants:migrate
```
