# ADR 0005: Recurrence and occurrence lifecycle

- Status: implemented in Phase 3
- Date: 2026-12-09

## Context

Recurring financial items are forecasts. They must not affect the confirmed ledger until a member confirms an occurrence. Repeated generation, concurrent confirmation, variable amounts, and calendar month boundaries must remain safe.

## Decision

- A recurrence stores its frequency, next civil due date, optional end date, and its original monthly day anchor.
- Monthly schedules preserve the original anchor. If that day is absent in a month, the occurrence uses that month's last day and returns to the anchor in later months.
- Generation locks the recurrence row, inserts unique occurrences, and advances the pointer in one database transaction. It is bounded to 366 occurrences per generation and a 365 day horizon.
- Confirmation claims only a pending occurrence, records amount, member, and timestamp, and inserts the linked transaction in the same transaction. The unique transaction occurrence key prevents duplicates.
- A retry reports an already confirmed occurrence. Skipping only changes a pending occurrence to skipped. Pausing, resuming, and ending affect recurrence status; no financial row is deleted.
- Household scope is derived from the authenticated membership and applied by every application command.

## Consequences

Only confirmed occurrences enter the transaction history. Suggested and confirmed amounts remain Decimal values. Database checks reject invalid recurrence intervals and incomplete confirmation state. Calendar behavior is covered by unit tests; retry and concurrency behavior is covered by PostgreSQL integration tests.
