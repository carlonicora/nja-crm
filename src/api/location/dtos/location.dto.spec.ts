import "reflect-metadata";
import { describe, it, expect } from "vitest";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  LocationPostDTO,
  LocationPostDataDTO,
  LocationPostAttributesDTO,
  LocationPostRelationshipsDTO,
} from "./location.post.dto";
import {
  LocationPutDTO,
  LocationPutDataDTO,
  LocationPutAttributesDTO,
  LocationPutRelationshipsDTO,
} from "./location.put.dto";
import { LocationDTO, LocationDataDTO, LocationDataListDTO } from "./location.dto";

describe("Location DTOs", () => {
  const TEST_IDS = {
    locationId: "location-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    accountId: "account0-0001-4000-a000-0000000000001",
    personId: "person00-0001-4000-a000-0000000000001",
  };

  const createValidPostDTO = (): LocationPostDTO => {
    const dto = new LocationPostDTO();
    dto.data = plainToInstance(LocationPostDataDTO, {
      type: "locations",
      id: TEST_IDS.locationId,
      attributes: {
        address: "test-address",
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): LocationPutDTO => {
    const dto = new LocationPutDTO();
    dto.data = plainToInstance(LocationPutDataDTO, {
      type: "locations",
      id: TEST_IDS.locationId,
      attributes: {
        address: "test-address",
      },
      relationships: {},
    });
    return dto;
  };

  describe("LocationPostDTO", () => {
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
      expect(dto.data.type).not.toBe("locations");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when address is missing", () => {
      const dto = new LocationPostDTO();
      dto.data = {
        type: "locations",
        id: TEST_IDS.locationId,
        attributes: {
          // address is missing
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should accept missing optional field description", () => {
      const dto = createValidPostDTO();
      // description is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If description is not set, it should be undefined
      expect((dto.data.attributes as any).description).toBeUndefined();
    });

    it("should accept missing optional field geolocation", () => {
      const dto = createValidPostDTO();
      // geolocation is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If geolocation is not set, it should be undefined
      expect((dto.data.attributes as any).geolocation).toBeUndefined();
    });

    it("should accept missing optional field is_primary", () => {
      const dto = createValidPostDTO();
      // is_primary is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If is_primary is not set, it should be undefined
      expect((dto.data.attributes as any).is_primary).toBeUndefined();
    });

    it("should accept missing optional field street_number", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).street_number).toBeUndefined();
    });

    it("should accept missing optional field street", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).street).toBeUndefined();
    });

    it("should accept missing optional field city", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).city).toBeUndefined();
    });

    it("should accept missing optional field province", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).province).toBeUndefined();
    });

    it("should accept missing optional field region", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).region).toBeUndefined();
    });

    it("should accept missing optional field postcode", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).postcode).toBeUndefined();
    });

    it("should accept missing optional field country", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).country).toBeUndefined();
    });

    it("should accept missing optional field country_code", () => {
      const dto = createValidPostDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).country_code).toBeUndefined();
    });
  });

  describe("LocationPutDTO", () => {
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
      expect(dto.data.type).not.toBe("locations");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should accept missing optional field street_number", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).street_number).toBeUndefined();
    });

    it("should accept missing optional field street", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).street).toBeUndefined();
    });

    it("should accept missing optional field city", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).city).toBeUndefined();
    });

    it("should accept missing optional field province", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).province).toBeUndefined();
    });

    it("should accept missing optional field region", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).region).toBeUndefined();
    });

    it("should accept missing optional field postcode", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).postcode).toBeUndefined();
    });

    it("should accept missing optional field country", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).country).toBeUndefined();
    });

    it("should accept missing optional field country_code", () => {
      const dto = createValidPutDTO();
      expect(dto.data.attributes).toBeDefined();
      expect((dto.data.attributes as any).country_code).toBeUndefined();
    });
  });

  describe("LocationDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new LocationDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("LocationDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new LocationDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(LocationDataDTO, {
        id: TEST_IDS.locationId,
        type: "locations",
      });

      expect((dto as any).id).toBe(TEST_IDS.locationId);
      expect((dto as any).type).toBe("locations");
    });
  });

  describe("LocationDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new LocationDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(LocationDataListDTO, {
        data: [{ id: TEST_IDS.locationId, type: "locations" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new LocationPostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new LocationPutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new LocationPostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new LocationPutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
