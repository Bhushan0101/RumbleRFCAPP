-- CreateTable
CREATE TABLE "news_photos" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "postId" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "news_photos_postId_fkey" FOREIGN KEY ("postId") REFERENCES "news_posts" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "news_photos_postId_displayOrder_idx" ON "news_photos"("postId", "displayOrder");
