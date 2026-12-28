-- Free-text gym name shown on passport + profile until an admin links a real Gym row.
ALTER TABLE "athletes" ADD COLUMN "pendingGymName" TEXT NOT NULL DEFAULT '';
