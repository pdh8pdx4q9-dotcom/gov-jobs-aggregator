# Security Checklist - gov-jobs-aggregator

- Implement JWT session expiry and refresh token mechanism (JWT expires in 15 mins, rolling refresh)
- Strict rate limiting on all public API endpoints using express-rate-limit (100 requests per 15 minutes)
- Sanitize database queries using parameterized pg client to prevent SQL Injection
- Block CORS access for non-production environments to avoid credential leaks
