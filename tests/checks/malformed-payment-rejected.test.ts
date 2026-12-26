import { describe, expect, it, vi } from "vitest";

import { malformedPaymentHeaders } from "../../src/fixtures/malformed-payment.js";
import { runMalformedPaymentRejectedCheck } from "../../src/checks/malformed-payment-rejected.js";
import { target } from "../fixtures.js";

function checkResponses(...statuses: number[]) {
  const fetchImpl = vi.fn<typeof fetch>();
  // The first request establishes the unpaid baseline.
  for (const status of [402, ...statuses]) {
    fetchImpl.mockResolvedValueOnce(new Response(null, { status }));
  }

  return runMalformedPaymentRejectedCheck({
    target,
    malformedHeaders: malformedPaymentHeaders,
    fetchImpl,
  });
}

describe("runMalformedPaymentRejectedCheck", () => {
  it("checks every malformed payment for a 400 or 402 rejection", async () => {
    const result = await checkResponses(400, 402, 400);

    expect(result.status).toBe("pass");
    expect(result.evidence).toEqual({ statuses: [400, 402, 400] });
  });

  it.each([200, 302, 500])(
    "fails on the first malformed payment that returns %i",
    async (status) => {
      const result = await checkResponses(status);

      expect(result.status).toBe("fail");
      expect(result.summary).toContain(String(status));
      expect(result.evidence).toEqual({ statuses: [status] });
    },
  );
});
