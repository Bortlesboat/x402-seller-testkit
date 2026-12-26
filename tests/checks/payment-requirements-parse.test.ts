import { describe, expect, it } from "vitest";

import { runPaymentRequirementsParseCheck } from "../../src/checks/payment-requirements-parse.js";
import { evmChallenge } from "../fixtures.js";

function parse(accepts: unknown) {
  return runPaymentRequirementsParseCheck({
    paymentRequired: { ...evmChallenge, accepts },
  });
}

describe("runPaymentRequirementsParseCheck", () => {
  it("passes for a valid accepted payment requirement", () => {
    const result = parse(evmChallenge.accepts);

    expect(result.status).toBe("pass");
    expect(result.summary).toContain("1 accepts");
  });

  it.each(["network", "scheme"])("identifies an empty %s", (field) => {
    const result = parse([{ ...evmChallenge.accepts[0], [field]: "" }]);

    expect(result.status).toBe("fail");
    expect(result.summary).toContain(`accepts.0.${field}`);
  });

  it("fails when the facilitator URL is present but invalid", () => {
    const result = parse([
      { ...evmChallenge.accepts[0], extra: { facilitatorUrl: "not-a-url" } },
    ]);

    expect(result.status).toBe("fail");
    expect(result.summary).toContain("facilitator");
  });

  it("rejects an empty accepts array", () => {
    const result = parse([]);

    expect(result.status).toBe("fail");
    expect(result.summary).toContain("accepts");
  });
});
