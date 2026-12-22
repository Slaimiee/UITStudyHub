import { z } from "zod";
const record = z.object({
  id: z.string().min(1).max(100),
  draft: z.string().max(30000),
  result: z.string().max(30000),
  history: z.array(
    z.object({
      at: z.int().nonnegative(),
      draft: z.string().max(30000),
      result: z.string().max(30000),
      passed: z.boolean(),
      errors: z.array(z.string().max(2000)),
      version: z.string().max(150),
    }),
  ),
});
export const labSchema = z
  .array(record)
  .refine((rows) => rows.length === new Set(rows.map((r) => r.id)).size);
export type LabRecord = z.infer<typeof record>;
