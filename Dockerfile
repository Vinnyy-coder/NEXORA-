FROM node:24-slim AS frontend
WORKDIR /src
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home nexora
COPY --chown=nexora:nexora backend ./backend
COPY --from=frontend --chown=nexora:nexora /src/dist ./frontend/dist
EXPOSE 10000
CMD ["sh", "-c", "mkdir -p \"${DATA_DIR:-/app/backend/data}\" && chown nexora:nexora \"${DATA_DIR:-/app/backend/data}\" && exec runuser -u nexora -- uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-10000} --workers 1"]
