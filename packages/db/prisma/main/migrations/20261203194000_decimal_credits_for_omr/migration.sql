-- Losslessly widen credit counters from INTEGER to DOUBLE PRECISION for fractional OMR verification billing (0.25 credit/paper)
ALTER TABLE "tenant"
  ALTER COLUMN "creditBalance" TYPE DOUBLE PRECISION USING "creditBalance"::DOUBLE PRECISION,
  ALTER COLUMN "totalCreditsUsed" TYPE DOUBLE PRECISION USING "totalCreditsUsed"::DOUBLE PRECISION;

ALTER TABLE "credit_transaction"
  ALTER COLUMN "amount" TYPE DOUBLE PRECISION USING "amount"::DOUBLE PRECISION,
  ALTER COLUMN "balance" TYPE DOUBLE PRECISION USING "balance"::DOUBLE PRECISION;
