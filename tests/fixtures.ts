import type { PaymentRequired } from "@x402/core/types";
import { onTestFinished, vi } from "vitest";

export const target = "http://localhost:4123/protected";

export const evmChallenge: PaymentRequired = {
  x402Version: 2,
  resource: {
    url: target,
    description: "Protected test resource",
    mimeType: "application/json",
  },
  accepts: [
    {
      scheme: "exact",
      network: "eip155:84532",
      amount: "10000",
      asset: "0x0000000000000000000000000000000000000001",
      payTo: "0x0000000000000000000000000000000000000002",
      maxTimeoutSeconds: 60,
      extra: {
        facilitatorUrl: "https://facilitator.example.com",
      },
    },
  ],
};

export function clearPaymentEnv() {
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });
  vi.stubEnv("FACILITATOR_URL", undefined);
  vi.stubEnv("X402_WALLET_ADDRESS", undefined);
  vi.stubEnv("X402_WALLET_PRIVATE_KEY", undefined);
}
