-- AlterTable
ALTER TABLE "Membership" ADD COLUMN "clientId" TEXT;

-- CreateIndex
CREATE INDEX "Membership_organizationId_clientId_idx" ON "Membership"("organizationId", "clientId");

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;
