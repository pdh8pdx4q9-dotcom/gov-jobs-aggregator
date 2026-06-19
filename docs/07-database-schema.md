# Database Schema - gov-jobs-aggregator

```sql
CREATE TABLE email_alerts (\n  id SERIAL PRIMARY KEY,\n  email VARCHAR(255) NOT NULL,\n  keywords TEXT,\n  category VARCHAR(100),\n  region VARCHAR(100),\n  last_sent_at TIMESTAMP\n);
```
