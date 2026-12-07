-- CreateEnum
CREATE TYPE "MetricSource" AS ENUM ('REAL', 'SIMULATED');

-- CreateTable
CREATE TABLE "metrics" (
    "id" UUID NOT NULL,
    "server_id" UUID NOT NULL,
    "cpu_usage" DOUBLE PRECISION NOT NULL,
    "memory_usage" DOUBLE PRECISION NOT NULL,
    "availability" DOUBLE PRECISION NOT NULL,
    "source" "MetricSource" NOT NULL DEFAULT 'SIMULATED',
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "metrics_server_id_recorded_at_idx" ON "metrics"("server_id", "recorded_at");

-- AddForeignKey
ALTER TABLE "metrics" ADD CONSTRAINT "metrics_server_id_fkey" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
