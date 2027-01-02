import { z } from "zod";

const name = z.string().trim().min(1).max(180);
const text = z.string().trim().min(1).max(10000);
const short = z.string().trim().min(1).max(400);
const ref = z
  .string()
  .regex(/^\$[a-zA-Z0-9_-]{1,60}$/)
  .optional();
const kind = z.enum(["chapter", "lesson", "card", "file", "question", "exam"]);
const page = z.int().positive().max(100000).optional();
const provenance = { source: name.optional(), page };
export const batchSchema = z
  .array(
    z.discriminatedUnion("op", [
      z.strictObject({ op: z.literal("chapter"), ref, name }),
      z.strictObject({
        op: z.literal("lesson"),
        ref,
        chapter: name,
        title: name,
        body: z.string().trim().min(1).max(100000),
        ...provenance,
      }),
      z.strictObject({
        op: z.literal("card"),
        ref,
        lesson: name,
        prompt: short,
        answer: text,
        ...provenance,
      }),
      z.strictObject({
        op: z.literal("file"),
        ref,
        name: name.regex(/^[^\\/:*?"<>|\x00-\x1f]+$/),
        base64: z.string().min(1).max(89478488),
        lesson: name.optional(),
        title: short.optional(),
      }),
      z.strictObject({
        op: z.literal("link"),
        ref,
        url: z.string().max(4096),
        lesson: name.optional(),
        title: short,
      }),
      z.strictObject({
        op: z.literal("question"),
        ref,
        chapter: name,
        source: name,
        page,
        prompt: short,
        answer: text,
        solution: text.optional(),
        choices: z
          .array(z.string().trim().min(1).max(1000))
          .min(2)
          .max(6)
          .optional(),
        correct: z.int().min(0).max(5).optional(),
      }),
      z.strictObject({
        op: z.literal("exam"),
        ref,
        title: short,
        source: name,
        questions: z.array(name).min(1).max(200),
      }),
      z.strictObject({
        op: z.literal("path"),
        ref,
        chapter: name,
        title: name,
        steps: z.array(name).min(1).max(200),
      }),
      z.strictObject({
        op: z.literal("edit"),
        kind,
        id: name,
        field: z.enum([
          "name",
          "title",
          "memo",
          "prompt",
          "answer",
          "body",
          "solution",
        ]),
        value: text,
      }),
      z.strictObject({ op: z.literal("delete"), kind, id: name }),
    ]),
  )
  .min(1)
  .max(200);
export const actionsSchema = z.toJSONSchema(batchSchema);
