# 0015. Backend host: Lambda, not App Runner

2026-10-04

## Context

[ADR-0011](0011-deployment-and-cicd.md) put the FastAPI backend in a container
on **App Runner** and rejected Lambda, reasoning that Lambda meant cold starts
plus a FastAPI-to-Lambda adapter (Mangum) — "more moving parts in the request
path for a service that's fine staying warm."

Three months of running it changed the weighting:

- **The warm container is the bill.** App Runner's smallest instance
  (0.25 vCPU / 0.5 GB, min 1) is the project's one real always-on cost — a few
  dollars a month at idle — for an API that serves a handful of requests a day.
- **The adapter story improved.** The **AWS Lambda Web Adapter** is a Lambda
  extension copied into the image that translates invocations into plain HTTP
  against the uvicorn server the container already runs. No Mangum, no handler
  rewrite, no second code path: the *same image* runs under `docker run`
  locally and on Lambda, which collapses the "more moving parts" objection.
- **API Gateway is not needed.** A **Lambda function URL** gives the function
  HTTPS directly, and CloudFront's `/api/*` behavior points at it — the same
  CDN-in-front shape as before, with no per-request API Gateway fee.

## Decision

Run the backend container image on **Lambda**:

- **Same image, one addition.** `backend/Dockerfile` copies the Lambda Web
  Adapter into `/opt/extensions/`. Extensions only run inside Lambda, so the
  image is unchanged everywhere else.
- **Function URL with IAM auth, behind CloudFront Origin Access Control.**
  CloudFront SigV4-signs its origin requests; an unsigned direct request is
  refused by the Lambda service *before the function runs or bills*. This
  supersedes the `X-Origin-Verify` header as the first cost guard — the header
  (and the middleware that checks it) stays as the second layer.
- **Deploys swap the image by tag.** The deploy workflow replaces
  `apprunner start-deployment` with `aws lambda update-function-code
  --image-uri <ecr>:<commit sha>`, so what is running is always traceable to a
  commit.
- **The secret moves at startup, not deploy time.** CloudFormation cannot
  resolve an SSM SecureString into a Lambda environment variable, so the
  function receives the parameter's *name* and the app fetches `DATABASE_URL`
  itself once at startup (`backend/api/config.py`). The value still never
  appears in the template, the image, or the repo.
- **Cost ceilings carry over.** Reserved concurrency (10) replaces App
  Runner's 3-instance autoscaling cap as the bound on worst-case compute spend.

## Consequences

- **The always-on cost is gone.** At this traffic the backend now sits inside
  Lambda's free tier; the stack's running costs are CloudFront pennies and ECR
  cents.
- **Cold starts exist.** A request that lands on a cold function waits a few
  seconds while the image starts. At this traffic that is most first-visits of
  the day; accepted as the price of scale-to-zero, and it pairs with a database
  (Neon) that cold-resumes the same way. The crash store's pool now validates
  connections on checkout and waits out a resuming database
  (`backend/api/crashes.py`) — required for Lambda's freeze/thaw lifecycle,
  and it also fixed the first-request-of-the-day 500 seen on App Runner.
- **One request per execution environment.** Lambda scales by starting more
  environments, so the single-uvicorn-worker-per-container choice from the App
  Runner era carries over unchanged.
- **The two-phase bootstrap stays.** The function, like App Runner before it,
  can't be created until an image exists at `:latest`, so the separate
  registry stack and its deploy order are unchanged.
- **boto3 joins the API's dependencies** for the one SSM read at startup,
  imported lazily so local dev and tests never touch it.
