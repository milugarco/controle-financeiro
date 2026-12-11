DELETE FROM "AuditLog"
WHERE "action"::text = 'LOGIN_SUCCEEDED'
   OR "module" = 'AUTHENTICATION';

CREATE TYPE "AuditAction_new" AS ENUM (
  'CREATED', 'UPDATED', 'DEACTIVATED', 'ACTIVATED', 'VOIDED',
  'CONFIRMED', 'SKIPPED', 'PAUSED', 'RESUMED', 'ENDED', 'CLOSED'
);

ALTER TABLE "AuditLog"
  ALTER COLUMN "action" TYPE "AuditAction_new"
  USING ("action"::text::"AuditAction_new");

DROP TYPE "AuditAction";
ALTER TYPE "AuditAction_new" RENAME TO "AuditAction";