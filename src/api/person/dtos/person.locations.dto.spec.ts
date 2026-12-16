import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { buildPersonDtos } from "./person.dtos";

describe("Person POST body locations", () => {
  const personId = "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e70";
  const accountId = "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e71";
  const contactDetailId = "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e72";
  const locationId = "0b6d4a52-7a8e-4c1e-9d0f-1a2b3c4d5e73";

  it("keeps the locations and contact details the create wizard sends through validation", async () => {
    const { Post } = buildPersonDtos({});
    const pipe = new ValidationPipe({ whitelist: true, transform: true });

    const body: any = await pipe.transform(
      {
        data: {
          type: "persons",
          id: personId,
          attributes: { first_name: "Ada", last_name: "Lovelace" },
          relationships: {
            account: { data: { type: "accounts", id: accountId } },
            contactdetails: { data: [{ type: "contact-details", id: contactDetailId }] },
            locations: { data: [{ type: "locations", id: locationId }] },
          },
        },
      },
      { type: "body", metatype: Post },
    );

    expect(body.data.relationships.locations.data).toEqual([expect.objectContaining({ id: locationId })]);
    expect(body.data.relationships.contactdetails.data).toEqual([expect.objectContaining({ id: contactDetailId })]);
  });
});
