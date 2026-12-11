CREATE TYPE "AuditAction" AS ENUM (
  'CREATED', 'UPDATED', 'DEACTIVATED', 'ACTIVATED', 'VOIDED',
  'CONFIRMED', 'SKIPPED', 'PAUSED', 'RESUMED', 'ENDED', 'CLOSED', 'LOGIN_SUCCEEDED'
);

CREATE TABLE "AuditLog" (
  "id" UUID NOT NULL,
  "householdId" UUID NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" "AuditAction" NOT NULL,
  "module" VARCHAR(40) NOT NULL,
  "entityType" VARCHAR(40) NOT NULL,
  "entityId" VARCHAR(64),
  "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "oldValue" JSONB,
  "newValue" JSONB,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditLog_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "AuditLog_householdId_occurredAt_id_idx" ON "AuditLog"("householdId", "occurredAt" DESC, "id" DESC);
CREATE INDEX "AuditLog_householdId_actorId_occurredAt_idx" ON "AuditLog"("householdId", "actorId", "occurredAt" DESC);
