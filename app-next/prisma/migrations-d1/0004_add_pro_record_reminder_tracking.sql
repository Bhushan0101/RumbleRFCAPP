-- Hand-copied from prisma/migrations/20261231132311_add_pro_record_reminder_tracking/migration.sql
-- Keep in sync — see docs/MIGRATIONS.md for the dual-tree rule.
-- AlterTable
ALTER TABLE "athlete_disciplines" ADD COLUMN "proRecordReminderSentAt" DATETIME;
