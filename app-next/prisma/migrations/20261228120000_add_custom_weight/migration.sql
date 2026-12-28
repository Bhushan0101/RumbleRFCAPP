-- Free-text weight shown when `division` is the sentinel "OTHER".
ALTER TABLE "athletes" ADD COLUMN "customWeight" TEXT NOT NULL DEFAULT '';
