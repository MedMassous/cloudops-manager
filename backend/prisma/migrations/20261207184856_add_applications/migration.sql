
-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('RUNNING', 'STOPPED', 'FAILED', 'UNKNOWN');

-- CreateTable
CREATE TABLE "applications" (
    "id" UUID NOT NULL,
    "environment_id" UUID NOT NULL,
    "server_id" UUID,
    "name" TEXT NOT NULL,
    "version" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'UNKNOWN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "applications_environment_id_idx" ON "applications"("environment_id");

-- CreateIndex
CREATE UNIQUE INDEX "applications_environment_id_name_key" ON "applications"("environment_id", "name");

-- CreateIndex
CREATE INDEX "applications_server_id_idx" ON "applications"("server_id");

-- CreateIndex
CREATE INDEX "applications_status_idx" ON "applications"("status");

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_environment_id_fkey" FOREIGN KEY ("environment_id") REFERENCES "environments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_server_id_fkey" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
