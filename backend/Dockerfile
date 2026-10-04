# Backend container image for AWS Lambda.
#
# Build from the REPO ROOT (build context = the whole repo), not from backend/,
# because the API imports the monorepo-local `pipeline` package and reads data
# files from shared/. The deploy workflow runs:
#
#   docker build -f backend/Dockerfile -t sierra-pass-watch-api .
#
# slim = the small Debian-based Python image: everything we need, none of the
# build tools we don't (psycopg ships prebuilt Linux wheels, so no compiler is
# required).
FROM python:3.13-slim

# The Lambda Web Adapter: a Lambda extension that translates function
# invocations into plain HTTP requests against the uvicorn server the CMD
# starts. It is what lets this ordinary web-server image run on Lambda
# unchanged — and because extensions only run inside Lambda, the same image
# still works under plain `docker run` for local use.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.0.1 /lambda-adapter /opt/extensions/lambda-adapter
# Don't route traffic to uvicorn until it actually answers; the default
# readiness probe path (/) would 404 here.
ENV AWS_LWA_READINESS_CHECK_PATH=/api/health

# PYTHONUNBUFFERED  — print logs the instant they happen, so the Lambda log
#                     tail is live instead of showing nothing until a buffer fills.
# PYTHONDONTWRITEBYTECODE — don't litter the image with .pyc files.
# PIP_NO_CACHE_DIR  — don't keep pip's download cache in the image layer.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# 1) The pipeline package first. The API imports pipeline.regime (one classifier
#    labels forecasts, live readings and crash history), and its pyproject lives
#    at the repo root. Copy only what pip needs to resolve and install it, so a
#    change to the API code doesn't bust this layer's Docker cache.
COPY pyproject.toml ./
COPY pipeline/ ./pipeline/
RUN pip install .

# 2) The API package. Its pyproject depends on sierra-pass-watch-pipeline, which
#    step 1 already installed, so pip won't reach out to PyPI looking for it.
COPY backend/ ./backend/
RUN pip install ./backend

# 3) Runtime data the API reads on each request: route drive-lines and the
#    weather-regime cases (shared/). No database, no network to load these.
COPY shared/ ./shared/

# config.py normally finds shared/ by walking up from its own file location.
# Once pip-installs the API into site-packages, that relative walk no longer
# lands on /app/shared, so point SHARED_DIR at it explicitly.
ENV SHARED_DIR=/app/shared

# The adapter forwards each invocation to this port (it reads PORT too). Bind
# 0.0.0.0 so the adapter can reach the server; 127.0.0.1 would refuse it.
ENV PORT=8080
EXPOSE 8080

# One uvicorn worker per container on purpose: Lambda runs ONE request per
# execution environment and scales by starting more of them, so extra workers
# would only sit idle and widen the memory footprint.
CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${PORT} --no-server-header"]
