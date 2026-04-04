-- CreateTable
CREATE TABLE "Worker" (
    "worker_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "zone_id" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'Zomato',
    "avg_daily_hours" DOUBLE PRECISION NOT NULL DEFAULT 8,
    "monthly_earnings" INTEGER NOT NULL DEFAULT 18000,
    "trust_score" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "weeks_active" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Worker_pkey" PRIMARY KEY ("worker_id")
);

-- CreateTable
CREATE TABLE "Policy" (
    "policy_id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "premium_amount" INTEGER NOT NULL,
    "max_coverage" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "start_date" TEXT NOT NULL,
    "end_date" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Policy_pkey" PRIMARY KEY ("policy_id")
);

-- CreateTable
CREATE TABLE "Claim" (
    "claim_id" TEXT NOT NULL,
    "worker_id" TEXT NOT NULL,
    "policy_id" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL,
    "trigger_value" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "payout_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fraud_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fraud_decision" TEXT NOT NULL DEFAULT 'pending',
    "fraud_explanation" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("claim_id")
);

-- CreateTable
CREATE TABLE "TriggerEvent" (
    "event_id" TEXT NOT NULL,
    "zone_id" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL,
    "current_value" DOUBLE PRECISION NOT NULL,
    "duration_hours" DOUBLE PRECISION NOT NULL,
    "triggered" BOOLEAN NOT NULL DEFAULT false,
    "payout_min" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "payout_max" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "details" TEXT,
    "source" TEXT NOT NULL DEFAULT 'api_check',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TriggerEvent_pkey" PRIMARY KEY ("event_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Worker_phone_key" ON "Worker"("phone");

-- CreateIndex
CREATE INDEX "Worker_zone_id_idx" ON "Worker"("zone_id");

-- CreateIndex
CREATE INDEX "Worker_city_idx" ON "Worker"("city");

-- CreateIndex
CREATE INDEX "Worker_status_idx" ON "Worker"("status");

-- CreateIndex
CREATE INDEX "Policy_worker_id_idx" ON "Policy"("worker_id");

-- CreateIndex
CREATE INDEX "Policy_status_idx" ON "Policy"("status");

-- CreateIndex
CREATE INDEX "Claim_worker_id_idx" ON "Claim"("worker_id");

-- CreateIndex
CREATE INDEX "Claim_status_idx" ON "Claim"("status");

-- CreateIndex
CREATE INDEX "Claim_trigger_type_idx" ON "Claim"("trigger_type");

-- CreateIndex
CREATE INDEX "TriggerEvent_zone_id_idx" ON "TriggerEvent"("zone_id");

-- CreateIndex
CREATE INDEX "TriggerEvent_trigger_type_idx" ON "TriggerEvent"("trigger_type");

-- AddForeignKey
ALTER TABLE "Policy" ADD CONSTRAINT "Policy_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "Worker"("worker_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "Worker"("worker_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "Policy"("policy_id") ON DELETE RESTRICT ON UPDATE CASCADE;
