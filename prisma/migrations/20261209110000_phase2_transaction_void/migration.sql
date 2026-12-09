ALTER TABLE "Transaction"
ADD COLUMN "voidedAt" TIMESTAMPTZ(3),
ADD COLUMN "voidedById" TEXT,
ADD COLUMN "voidReason" VARCHAR(250);

ALTER TABLE "Transaction"
ADD CONSTRAINT "Transaction_voidedById_fkey"
FOREIGN KEY ("voidedById") REFERENCES "user"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Transaction_active_household_date_idx"
ON "Transaction" ("householdId", "occurredOn" DESC)
WHERE "voidedAt" IS NULL;
