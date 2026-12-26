import { describe, expect, it } from "vitest";
import { encodePaymentRequiredHeader } from "@x402/core/http";

import { runChallengeShapeCheck } from "../../src/checks/challenge-shape.js";
import { evmChallenge, target } from "../fixtures.js";

function probe(status: number, header?: string) {
  return runChallengeShapeCheck({
    target,
    fetchImpl: async () =>
      new Response(null, {
        status,
        headers: header ? { "PAYMENT-REQUIRED": header } : {},
      }),
  });
}

describe("runChallengeShapeCheck", () => {
  it("returns the decoded challenge as evidence for a valid 402", async () => {
    const result = await probe(402, encodePaymentRequiredHeader(evmChallenge));

    expect(result.status).toBe("pass");
    expect(result.evidence).toEqual(evmChallenge);
  });

  it("fails when 402 is returned without the PAYMENT-REQUIRED header", async () => {
    const result = await probe(402);

    expect(result.status).toBe("fail");
    expect(result.fix).toContain("PAYMENT-REQUIRED");
  });

  it("fails when an unpaid probe incorrectly returns 200", async () => {
    const result = await probe(200);

    expect(result.status).toBe("fail");
    expect(result.summary).toContain("Expected 402");
  });

  it("rejects a malformed PAYMENT-REQUIRED header", async () => {
    const result = await probe(402, "not-base64");

    expect(result.status).toBe("fail");
    expect(result.summary).toContain("Invalid PAYMENT-REQUIRED header");
  });

  it("rejects a decoded challenge with an invalid schema", async () => {
    const header = Buffer.from(
      JSON.stringify({ x402Version: 2, accepts: [] }),
    ).toString("base64");
    const result = await probe(402, header);

    expect(result.status).toBe("fail");
    expect(result.summary).toContain("schema");
  });
});
