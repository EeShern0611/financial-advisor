FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY data ./data
COPY sources ./sources
COPY web ./web

RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
# shell form so ${PORT} expands; exec makes uvicorn PID 1 (SIGTERM works); no access log keeps client IPs out of logs
CMD exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log
