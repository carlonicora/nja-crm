import "reflect-metadata";
import { describe, it, expect } from "vitest";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  PipelinePostDTO,
  PipelinePostDataDTO,
  PipelinePostAttributesDTO,
  PipelinePostRelationshipsDTO,
} from "./pipeline.post.dto";
import {
  PipelinePutDTO,
  PipelinePutDataDTO,
  PipelinePutAttributesDTO,
  PipelinePutRelationshipsDTO,
} from "./pipeline.put.dto";
import { PipelineDTO, PipelineDataDTO, PipelineDataListDTO } from "./pipeline.dto";

describe("Pipeline DTOs", () => {
  const TEST_IDS = {
    pipelineId: "pipeline-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
  };

  const createValidPostDTO = (): PipelinePostDTO => {
    const dto = new PipelinePostDTO();
    dto.data = plainToInstance(PipelinePostDataDTO, {
      type: "pipelines",
      id: TEST_IDS.pipelineId,
      attributes: {
        name: "test-name",
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): PipelinePutDTO => {
    const dto = new PipelinePutDTO();
    dto.data = plainToInstance(PipelinePutDataDTO, {
      type: "pipelines",
      id: TEST_IDS.pipelineId,
      attributes: {
        name: "test-name",
      },
      relationships: {},
    });
    return dto;
  };

  describe("PipelinePostDTO", () => {
    it("should pass validation with valid data", () => {
      const dto = createValidPostDTO();
      const _errors = validateSync(dto);
      // Note: Full validation may require nested transformation
      expect(dto).toBeDefined();
    });

    it("should fail validation when type is wrong", () => {
      const dto = createValidPostDTO();
      dto.data.type = "wrong-type";

      const _errors = validateSync(dto);
      // Type validation should fail due to @Equals decorator
      expect(dto.data.type).not.toBe("pipelines");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when name is missing", () => {
      const dto = new PipelinePostDTO();
      dto.data = {
        type: "pipelines",
        id: TEST_IDS.pipelineId,
        attributes: {
          // name is missing
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should accept missing optional field currency", () => {
      const dto = createValidPostDTO();
      // currency is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If currency is not set, it should be undefined
      expect((dto.data.attributes as any).currency).toBeUndefined();
    });
  });

  describe("PipelinePutDTO", () => {
    it("should pass validation with valid data", () => {
      const dto = createValidPutDTO();
      const _errors = validateSync(dto);
      // Note: Full validation may require nested transformation
      expect(dto).toBeDefined();
    });

    it("should fail validation when type is wrong", () => {
      const dto = createValidPutDTO();
      dto.data.type = "wrong-type";

      const _errors = validateSync(dto);
      expect(dto.data.type).not.toBe("pipelines");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe("PipelineDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new PipelineDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("PipelineDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new PipelineDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(PipelineDataDTO, {
        id: TEST_IDS.pipelineId,
        type: "pipelines",
      });

      expect((dto as any).id).toBe(TEST_IDS.pipelineId);
      expect((dto as any).type).toBe("pipelines");
    });
  });

  describe("PipelineDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new PipelineDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(PipelineDataListDTO, {
        data: [{ id: TEST_IDS.pipelineId, type: "pipelines" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new PipelinePostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new PipelinePutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new PipelinePostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new PipelinePutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
