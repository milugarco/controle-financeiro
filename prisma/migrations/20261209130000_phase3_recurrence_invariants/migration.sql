ALTER TABLE "Recurrence"
ADD CONSTRAINT "Recurrence_defaultAmount_positive"
CHECK ("defaultAmount" > 0);

ALTER TABLE "Recurrence"
ADD CONSTRAINT "Recurrence_dates_valid"
CHECK ("endsOn" IS NULL OR "endsOn" >= "startsOn");

ALTER TABLE "Recurrence"
ADD CONSTRAINT "Recurrence_interval_configuration"
CHECK (
  ("frequency" = 'CUSTOM' AND "intervalDays" IS NOT NULL AND "intervalDays" BETWEEN 1 AND 365 AND "monthlyAnchorDay" IS NULL)
  OR ("frequency" = 'MONTHLY' AND "intervalDays" IS NULL AND "monthlyAnchorDay" IS NOT NULL AND "monthlyAnchorDay" BETWEEN 1 AND 31)
  OR ("frequency" IN ('DAILY', 'WEEKLY') AND "intervalDays" IS NULL AND "monthlyAnchorDay" IS NULL)
);

ALTER TABLE "RecurrenceOccurrence"
ADD CONSTRAINT "RecurrenceOccurrence_suggestedAmount_positive"
CHECK ("suggestedAmount" > 0);

ALTER TABLE "RecurrenceOccurrence"
ADD CONSTRAINT "RecurrenceOccurrence_confirmation_consistent"
CHECK (
  ("status" = 'CONFIRMED' AND "confirmedAmount" IS NOT NULL AND "confirmedAmount" > 0 AND "confirmedById" IS NOT NULL AND "confirmedAt" IS NOT NULL)
  OR ("status" IN ('PENDING', 'SKIPPED') AND "confirmedAmount" IS NULL AND "confirmedById" IS NULL AND "confirmedAt" IS NULL)
);

CREATE INDEX "RecurrenceOccurrence_recurrence_status_date_idx"
ON "RecurrenceOccurrence" ("recurrenceId", "status", "scheduledDate");
