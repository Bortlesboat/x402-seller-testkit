import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";
import {
  encodePaymentRequiredHeader,
  encodePaymentResponseHeader,
} from "@x402/core/http";

import { runCli } from "../../src/cli/run.js";
import {
  buildLocalMockPaymentRequired,
  buildLocalMockSettleResponse,
} from "../../src/fixtures/local-mock.js";
import { clearPaymentEnv, target } from "../fixtures.js";

function challenge() {
  const required = buildLocalMockPaymentRequired(
    target,
    "https://facilitator.example.com",
  );
  return new Response(null, {
    status: 402,
    headers: { "PAYMENT-REQUIRED": encodePaymentRequiredHeader(required) },
  });
}

describe("runCli", () => {
  it("requires both --target and --profile", async () => {
    const lines: string[] = [];
    const exitCode = await runCli(["run"], {
      fetchImpl: vi.fn(),
      writeLine: (line) => lines.push(line),
    });

    expect(exitCode).toBe(1);
    expect(lines.join("\n")).toContain("--target");
    expect(lines.join("\n")).toContain("--profile");
  });

  it("prints checks in order and writes the same results to JSON", async ({
    onTestFinished,
  }) => {
    const dir = await mkdtemp(join(tmpdir(), "x402-testkit-"));
    onTestFinished(() => rm(dir, { recursive: true, force: true }));
    const reportPath = join(dir, "report.json");
    const lines: string[] = [];
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValueOnce(challenge());
    for (const status of [402, 400, 402, 400]) {
      fetchImpl.mockResolvedValueOnce(new Response(null, { status }));
    }
    fetchImpl.mockResolvedValueOnce(
      new Response(null, {
        status: 200,
        headers: {
          "PAYMENT-RESPONSE": encodePaymentResponseHeader(
            buildLocalMockSettleResponse(),
          ),
        },
      }),
    );

    const exitCode = await runCli(
      [
        "run",
        "--target",
        target,
        "--profile",
        "local-mock",
        "--report-json",
        reportPath,
      ],
      { fetchImpl, writeLine: (line) => lines.push(line) },
    );

    const checks = [
      "challenge-shape",
      "payment-requirements-parse",
      "malformed-payment-rejected",
      "success-path",
    ];
    expect(exitCode).toBe(0);
    expect(lines).toEqual([
      ...checks.map((id) => expect.stringContaining(`${id}: pass`)),
      `report-json: ${reportPath}`,
    ]);
    const report = JSON.parse(await readFile(reportPath, "utf8"));
    expect(report).toMatchObject({
      target,
      profile: "local-mock",
      results: checks.map((id) => ({ id, status: "pass" })),
    });
  });

  it("explains why the paid check is skipped without payment env", async () => {
    clearPaymentEnv();
    const lines: string[] = [];
    const exitCode = await runCli(
      ["run", "--target", target, "--profile", "basic-evm"],
      {
        fetchImpl: async () => challenge(),
        writeLine: (line) => lines.push(line),
      },
    );

    expect(exitCode).toBe(0);
    expect(lines).toContainEqual(
      expect.stringMatching(/^success-path: skip .*payment env is missing/),
    );
  });
});
