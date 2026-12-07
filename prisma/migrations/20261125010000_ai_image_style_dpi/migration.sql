-- Image Generator (the user, 2026-11-25): the style a picture was made in and
-- the resolution recorded in its file (300 for print, 72 for the screen).
ALTER TABLE "AiImage" ADD COLUMN "style" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AiImage" ADD COLUMN "dpi" INTEGER NOT NULL DEFAULT 0;
