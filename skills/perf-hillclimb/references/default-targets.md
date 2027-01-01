# Default targets

Use matching defaults if the user gives no target; otherwise agree on a workload-specific ceiling.

| Layer | Metric | Default ceiling |
| --- | --- | --- |
| Backend/API | Response time | P50 < 200 ms, P95 < 1 s |
| Database | Query time | P95 < 100 ms |
| Frontend | Core Web Vitals | P75 LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 |
| Load | Capacity | 2x expected peak at < 1% errors |
