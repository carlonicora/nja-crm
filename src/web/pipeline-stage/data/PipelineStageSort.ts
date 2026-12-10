import { PipelineStageInterface } from "./PipelineStageInterface";

export function sortPipelineStages(stages: PipelineStageInterface[]): PipelineStageInterface[] {
  return [...stages].sort((a, b) => {
    if (a.is_lost !== b.is_lost) return a.is_lost ? 1 : -1;
    if (a.is_won !== b.is_won) return a.is_won ? 1 : -1;
    return a.percentage - b.percentage;
  });
}
