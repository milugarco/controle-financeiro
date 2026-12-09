ALTER TABLE "Recurrence"
ADD CONSTRAINT "Recurrence_nextDueDate_valid"
CHECK ("nextDueDate" >= "startsOn");
