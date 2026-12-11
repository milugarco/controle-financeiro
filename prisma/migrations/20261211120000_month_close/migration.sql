ALTER TABLE "Category"
ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "MonthClose" (
    "id" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "closedMonth" DATE NOT NULL,
    "closingBalance" DECIMAL(14,2) NOT NULL,
    "closedById" TEXT NOT NULL,
    "closedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MonthClose_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Transaction"
ADD COLUMN "monthCloseId" UUID;

CREATE UNIQUE INDEX "MonthClose_householdId_closedMonth_key"
ON "MonthClose"("householdId", "closedMonth");

CREATE INDEX "MonthClose_householdId_closedAt_idx"
ON "MonthClose"("householdId", "closedAt");

CREATE UNIQUE INDEX "Transaction_monthCloseId_key"
ON "Transaction"("monthCloseId");

ALTER TABLE "MonthClose"
ADD CONSTRAINT "MonthClose_householdId_fkey"
FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MonthClose"
ADD CONSTRAINT "MonthClose_closedById_fkey"
FOREIGN KEY ("closedById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Transaction"
ADD CONSTRAINT "Transaction_monthCloseId_fkey"
FOREIGN KEY ("monthCloseId") REFERENCES "MonthClose"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
