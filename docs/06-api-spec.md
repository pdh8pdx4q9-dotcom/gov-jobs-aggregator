# API Specification - gov-jobs-aggregator

## Endpoints
POST /api/v1/users/register - Register a new user
POST /api/v1/users/login - Login user & return JWT token
GET /api/v1/jobs/match - Retrieve job matches with AI scoring
POST /api/v1/alerts/subscribe - Subscribe to job notifications (Line/Email)
GET /api/v1/predictions/salary - Estimate job salary brackets based on level and ministry

## Response Format
- Success: JSON object with status metadata and payload
- Error: Structured JSON response outlining error codes and user-friendly error messages
