import { describe, it, expect } from "vitest";
import { sortPipelineStages } from "../PipelineStageSort";
import { PipelineStageInterface } from "../PipelineStageInterface";

const makeStage = (overrides: Partial<PipelineStageInterface> & { percentage: number }): PipelineStageInterface =>
  ({
    id: "id",
    name: "stage",
    is_won: false,
    is_lost: false,
    color: "",
    ...overrides,
  }) as unknown as PipelineStageInterface;

describe("sortPipelineStages", () => {
  it("should sort regular stages by percentage ascending", () => {
    const stages = [makeStage({ percentage: 70 }), makeStage({ percentage: 10 }), makeStage({ percentage: 50 })];
    const sorted = sortPipelineStages(stages);
    expect(sorted.map((s) => s.percentage)).toEqual([10, 50, 70]);
  });

  it("should place is_won second-to-last", () => {
    const stages = [
      makeStage({ percentage: 100, is_won: true }),
      makeStage({ percentage: 10 }),
      makeStage({ percentage: 50 }),
    ];
    const sorted = sortPipelineStages(stages);
    expect(sorted[2].is_won).toBe(true);
  });

  it("should place is_lost last", () => {
    const stages = [
      makeStage({ percentage: 0, is_lost: true }),
      makeStage({ percentage: 10 }),
      makeStage({ percentage: 100, is_won: true }),
    ];
    const sorted = sortPipelineStages(stages);
    expect(sorted[0].percentage).toBe(10);
    expect(sorted[1].is_won).toBe(true);
    expect(sorted[2].is_lost).toBe(true);
  });

  it("should not mutate the original array", () => {
    const stages = [makeStage({ percentage: 50 }), makeStage({ percentage: 10 })];
    const original = [...stages];
    sortPipelineStages(stages);
    expect(stages).toEqual(original);
  });
});
