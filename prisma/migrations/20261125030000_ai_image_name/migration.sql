-- Image Generator batches (the user, 2026-11-25): the file name a picture is
-- downloaded under, from the batch's common file name or centre.
ALTER TABLE "AiImage" ADD COLUMN "name" TEXT NOT NULL DEFAULT '';
