import { describe, expect, it } from "vitest";
import { encodePaymentResponseHeader } from "@x402/core/http";
import type { SettleResponse } from "@x402/core/types";

import { runSuccessPathCheck } from "../../src/checks/success-path.js";
import { startLocalExpressServer } from "../../examples/local-express/server.js";
import { startMockFacilitator } from "../../examples/local-express/mock-facilitator.js";
import { buildLocalMockPaymentRequired } from "../../src/fixtures/local-mock.js";
import { target } from "../fixtures.js";

describe("runSuccessPathCheck", () => {
  it("passes against the local mock seller and facilitator", async ({
    onTestFinished,
  }) => {
    const facilitator = await startMockFacilitator();
    onTestFinished(facilitator.close);

    const seller = await startLocalExpressServer({
      facilitatorUrl: facilitator.baseUrl,
    });
    onTestFinished(seller.close);

    const result = await runSuccessPathCheck({
      target: `${seller.baseUrl}/protected`,
      payment: {
        mode: "mock",
        ready: true,
        missing: [],
      },
    });

    expect(result.status).toBe("pass");
    expect(result.summary).toContain("PAYMENT-RESPONSE");
  });

  it("fails when the settlement response does not match the challenged amount", async () => {
    const mismatchedSettlement: SettleResponse = {
      success: true,
      payer: "mock-payer",
      transaction: "0xmocksettlement",
      network: "mock:local",
      amount: "9999",
    };

    const fetchImpl = async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          "PAYMENT-RESPONSE": encodePaymentResponseHeader(mismatchedSettlement),
        },
      });

    const result = await runSuccessPathCheck({
      target,
      payment: {
        mode: "mock",
        ready: true,
        missing: [],
      },
      paymentRequired: buildLocalMockPaymentRequired(
        target,
        "http://localhost:4000",
      ),
      fetchImpl,
    });

    expect(result.status).toBe("fail");
    expect(result.summary).toContain("amount");
  });
});
