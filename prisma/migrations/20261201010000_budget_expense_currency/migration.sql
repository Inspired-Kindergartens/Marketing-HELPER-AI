-- Budget: a purchase can be typed in NZD, USD or AUD. "amount" stays the NZD
-- figure every calculation uses; originalAmount and exchangeRate are what was
-- typed and the rate it was converted at (null for NZD).
ALTER TABLE "BudgetExpense" ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'NZD';
ALTER TABLE "BudgetExpense" ADD COLUMN "originalAmount" DECIMAL(12,2);
ALTER TABLE "BudgetExpense" ADD COLUMN "exchangeRate" DECIMAL(12,6);
