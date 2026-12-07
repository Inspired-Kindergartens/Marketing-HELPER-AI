-- Image Generator (the user, 2026-11-25): saved templates of the form's
-- fields, and the form as it was last left.
CREATE TABLE "ImageGeneratorTemplate" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "settings" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImageGeneratorTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ImageGeneratorTemplate_name_key" ON "ImageGeneratorTemplate"("name");

CREATE TABLE "ImageGeneratorLastSetting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "settings" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImageGeneratorLastSetting_pkey" PRIMARY KEY ("id")
);
