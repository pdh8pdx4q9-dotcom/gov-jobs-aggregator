# API Specification - gov-jobs-aggregator

## Core Endpoints
- `POST /api/v1/auth/register` - Create user profile and credentials
- `POST /api/v1/auth/login` - Authenticate user and return JWT session tokens
- `GET /api/v1/gov-jobs-aggregator/dashboard` - Retrieve personalized dashboard state
- `POST /api/v1/gov-jobs-aggregator/action` - Commit workspace changes or state mutations
- `GET /api/v1/gov-jobs-aggregator/analytics` - Extract statistics, user progress, or summaries

## Response Format
- **Success (200/201):**
  ```json
  {
    "status": "success",
    "data": {}
  }
  ```
- **Error (400/401/403/500):**
  ```json
  {
    "status": "error",
    "message": "User-friendly description of what went wrong",
    "code": "ERROR_CODE"
  }
  ```
