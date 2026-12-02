-- Phase 5a: enquiries get their own fields, a status and a category; the admin gets notifications.
-- Additive only: no column or row is removed. (docs/v3/ADMIN_PLAN.md)

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'REPLIED', 'WON', 'NOT_A_FIT', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "EnquiryCategory" AS ENUM ('LEAD', 'PITCH', 'HELD');

-- AlterTable
ALTER TABLE "ContactSubmission"
ADD COLUMN "company" TEXT,
ADD COLUMN "needs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "budget" TEXT,
ADD COLUMN "timeline" TEXT,
ADD COLUMN "source" TEXT,
ADD COLUMN "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
ADD COLUMN "category" "EnquiryCategory" NOT NULL DEFAULT 'LEAD',
ADD COLUMN "heldReason" TEXT,
ADD COLUMN "notes" TEXT,
ADD COLUMN "repliedAt" TIMESTAMP(3),
ADD COLUMN "nudgedAt" TIMESTAMP(3),
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Backfill: everything already in the inbox came from the v2 home-page form.
UPDATE "ContactSubmission" SET "source" = '/#contact' WHERE "source" IS NULL;
-- Messages already opened in the admin are treated as handled.
UPDATE "ContactSubmission" SET "status" = 'ARCHIVED' WHERE "readAt" IS NOT NULL;
-- File the sales pitches already sitting in the inbox (same signals as src/features/enquiries/classify.ts).
UPDATE "ContactSubmission"
SET "category" = 'PITCH'
WHERE "message" ~* '(\mseo\M|rank(ing)? (your|on|at)|first page of google|1st page|top page|backlinks?|link.?building|guest post|outsourc|white.?label|offshore|lead generation services|pricing and proposals|seo packages)';

-- CreateIndex
CREATE INDEX "ContactSubmission_category_status_createdAt_idx" ON "ContactSubmission"("category", "status", "createdAt");

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "href" TEXT,
    "dedupe" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Notification_dedupe_key" ON "Notification"("dedupe");

-- CreateIndex
CREATE INDEX "Notification_readAt_createdAt_idx" ON "Notification"("readAt", "createdAt");
