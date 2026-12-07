-- Image Generator (the user, 2026-11-25): three pictures from one prompt are
-- kept as a set, so they can be previewed side by side.
ALTER TABLE "AiImage" ADD COLUMN "groupId" TEXT NOT NULL DEFAULT '';
