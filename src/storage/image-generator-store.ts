// Image Generator: the saved templates and the form as it was last left.
// Both hold the form's fields as they are (ImageGeneratorSettings); whoever
// reads them cleans them (cleanImageGeneratorSettings) before use.
import { prisma } from "../db.js";

export type ImageGeneratorTemplateRecord = { id: number; name: string; settings: unknown };

export type ImageGeneratorSettingsStore = {
  readLast(): Promise<unknown | null>;
  saveLast(settings: object): Promise<void>;
  listTemplates(): Promise<ImageGeneratorTemplateRecord[]>;
  // Saving under a name that is already there replaces that template.
  saveTemplate(name: string, settings: object): Promise<ImageGeneratorTemplateRecord>;
  deleteTemplate(id: number): Promise<void>;
};

export const imageGeneratorSettingsStore: ImageGeneratorSettingsStore = {
  async readLast() {
    return (await prisma.imageGeneratorLastSetting.findUnique({ where: { id: 1 } }))?.settings ?? null;
  },
  async saveLast(settings) {
    await prisma.imageGeneratorLastSetting.upsert({ where: { id: 1 }, create: { id: 1, settings }, update: { settings } });
  },
  listTemplates: () => prisma.imageGeneratorTemplate.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, settings: true } }),
  saveTemplate: (name, settings) =>
    prisma.imageGeneratorTemplate.upsert({ where: { name }, create: { name, settings }, update: { settings }, select: { id: true, name: true, settings: true } }),
  async deleteTemplate(id) {
    await prisma.imageGeneratorTemplate.deleteMany({ where: { id } });
  },
};
