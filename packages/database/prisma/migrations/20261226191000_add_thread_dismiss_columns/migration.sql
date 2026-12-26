-- AlterTable
ALTER TABLE "reddit_thread"
  ADD COLUMN IF NOT EXISTS "isDismissed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "dismissedAt" TIMESTAMP(3);

-- DropIndex
DROP INDEX IF EXISTS "reddit_thread_projectId_channel_isDone_redditCreatedAt_idx";

-- CreateIndex
CREATE INDEX IF NOT EXISTS "reddit_thread_projectId_channel_isDone_isDismissed_created_idx"
  ON "reddit_thread"("projectId", "channel", "isDone", "isDismissed", "redditCreatedAt");
