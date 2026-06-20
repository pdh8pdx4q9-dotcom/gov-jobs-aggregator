# Security Checklist - gov-jobs-aggregator

## Authentication & Authorization
- [ ] Enforce JWT expiry tokens (e.g. 15 minutes session duration)
- [ ] Implement secure rolling refresh token pathways
- [ ] Securely hash all passwords using bcrypt (rounds >= 10)

## API Security
- [ ] Implement rate limiting using Express rate limit (max 100 requests per 15 minutes)
- [ ] Parameterize all SQL/database queries to neutralize SQL injection vectors
- [ ] Sanitize all incoming payload properties to protect against XSS/HTML Injection

## Infrastructure
- [ ] Configure Strict Transport Security (HSTS) headers over SSL
- [ ] Set up Strict Content Security Policy (CSP) blocking unauthorized scripts
- [ ] Establish strict CORS whitelist origins matching production domains
