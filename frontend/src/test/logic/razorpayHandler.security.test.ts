import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/utils/authClient", () => ({
  ensureAccessTokenFresh: vi.fn().mockResolvedValue("test-access-token"),
}));

import { openRazorpayCheckout } from "@/utils/razorpayHandler";

describe("Razorpay checkout diagnostics", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("does not log gateway options, customer PII, or a UPI VPA", async () => {
    let gatewayOptions: any;
    const open = vi.fn();
    class MockRazorpay {
      constructor(options: any) {
        gatewayOptions = options;
        return { open, on: vi.fn() } as any;
      }
    }
    vi.stubGlobal("window", { Razorpay: MockRazorpay });
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await openRazorpayCheckout({
      orderId: "order-safe-42",
      key: "rzp_test_key",
      amount: 12500,
      currency: "INR",
      prefill: {
        name: "A Customer",
        email: "person@example.test",
        contact: "+919876543210",
        vpa: "person@upi",
      },
      upiId: "person@upi",
      onSuccess: vi.fn(),
      onPaymentFailure: vi.fn(),
    });

    // Sensitive data must still reach the provider checkout, but never diagnostics.
    expect(gatewayOptions.prefill).toMatchObject({
      name: "A Customer",
      email: "person@example.test",
      contact: "+919876543210",
      vpa: "person@upi",
    });
    expect(gatewayOptions.upi.vpa).toBe("person@upi");
    expect(open).toHaveBeenCalledTimes(1);

    const diagnostics = JSON.stringify([
      ...info.mock.calls,
      ...log.mock.calls,
      ...error.mock.calls,
    ]);
    for (const secret of [
      "A Customer",
      "person@example.test",
      "+919876543210",
      "person@upi",
      "rzp_test_key",
      "test-access-token",
    ]) {
      expect(diagnostics).not.toContain(secret);
    }
    expect(diagnostics).toContain("upi_collect");
  });
});
