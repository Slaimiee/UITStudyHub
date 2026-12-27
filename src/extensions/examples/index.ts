import type { ExtensionPackage, ExtensionRenderer } from "../sdk";
import { WeeklyPlanner } from "./WeeklyPlanner";
import { RoundRobin } from "./RoundRobin";
import { LearningBlocks, learningSchema } from "./LearningBlocks";
import { plannerConfig, workloadSchema } from "./models";
import weekly from "../../../examples/weekly-planner/extension.json";
import lab from "../../../examples/it007-round-robin/extension.json";
import lesson from "../../../examples/it007-learning-blocks/extension.json";
import "./examples.css";

export const examples = [weekly, lab, lesson] as ExtensionPackage[];
export const renderers: Record<string, ExtensionRenderer> = {
  "weekly-planner": Object.assign(WeeklyPlanner, {
    validateConfig: (config: unknown) =>
      plannerConfig.safeParse(config).success,
  }),
  "round-robin": Object.assign(RoundRobin, {
    validateConfig: (config: Record<string, unknown>) =>
      !Object.keys(config).length || workloadSchema.safeParse(config).success,
  }),
  "learning-blocks": Object.assign(LearningBlocks, {
    validateConfig: (config: unknown) =>
      learningSchema.safeParse(config).success,
  }),
};
