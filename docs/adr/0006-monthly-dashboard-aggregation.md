# ADR 0006: Monthly dashboard aggregation

- Status: implemented in Phase 4
- Date: 2026-12-09

## Decision

- The dashboard reports confirmed income, confirmed expenses, and net result for one selected civil month. It does not present that monthly net as a lifetime account balance.
- Aggregation groups non-voided transactions by civil date and type in PostgreSQL. Decimal totals stay as Decimal through domain calculation and formatting.
- The chart groups amounts into seven-day buckets. Recent history is queried separately and limited to eight items; both reads run in parallel and use the session-derived household scope.
- Pending and skipped recurrence occurrences are forecasts, not transactions, and are excluded by design. Void transactions are filtered from both totals and recent history.
- Month selection is validated as YYYY-MM and bounded with UTC civil-date boundaries to avoid timezone shifts.

## Consequences

The summary uses two database queries independent of the number of transactions in the selected month. Unit tests verify Decimal arithmetic and week bucketing; PostgreSQL integration tests compare dashboard results against source rows, month boundaries, and void/pending exclusions.
