-- Hand-copied from prisma/migrations/20261230140358_add_split_discipline_records/migration.sql
-- Keep in sync — see docs/MIGRATIONS.md for the dual-tree rule.
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_athlete_disciplines" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "athleteId" INTEGER NOT NULL,
    "martialArt" TEXT NOT NULL,
    "classCode" TEXT,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "proWins" INTEGER NOT NULL DEFAULT 0,
    "proLosses" INTEGER NOT NULL DEFAULT 0,
    "proDraws" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "athlete_disciplines_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_athlete_disciplines" ("athleteId", "classCode", "draws", "id", "isPrimary", "losses", "martialArt", "wins") SELECT "athleteId", "classCode", "draws", "id", "isPrimary", "losses", "martialArt", "wins" FROM "athlete_disciplines";
DROP TABLE "athlete_disciplines";
ALTER TABLE "new_athlete_disciplines" RENAME TO "athlete_disciplines";
CREATE UNIQUE INDEX "athlete_disciplines_athleteId_martialArt_key" ON "athlete_disciplines"("athleteId", "martialArt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
