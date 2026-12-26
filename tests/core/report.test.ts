import { describe, expect, it } from "vitest";

import { summarizeRun } from "../../src/core/report.js";
import { target } from "../fixtures.js";

describe("summarizeRun", () => {
  it("counts every result and prioritizes a failure over an earlier skip", () => {
    const result = summarizeRun({
      target,
      profile: "local-mock",
      results: [
        { id: "challenge-shape", status: "pass", summary: "402 returned" },
        { id: "payment-requirements-parse", status: "pass", summary: "Valid" },
        {
          id: "malformed-payment-rejected",
          status: "skip",
          summary: "Skipped for now",
          fix: "Wire up malformed header fixtures",
        },
        {
          id: "success-path",
          status: "fail",
          summary: "Expected 200 after payment",
          fix: "Check facilitator URL",
        },
      ],
    });

    expect(result.counts).toEqual({ pass: 2, fail: 1, skip: 1 });
    expect(result.nextFix).toBe("Check facilitator URL");
  });
});
