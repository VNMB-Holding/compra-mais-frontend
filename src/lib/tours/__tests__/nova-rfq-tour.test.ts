import { describe, it, expect, vi } from "vitest";
import { novaRfqTour } from "../nova-rfq-tour";

describe("novaRfqTour", () => {
  it("dispatches custom events on step callbacks and tour end", () => {
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");

    novaRfqTour.onTourEnd?.();
    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "rfq-tour-reset" }),
    );

    novaRfqTour.steps.forEach((step) => {
      step.onBeforeStep?.();
    });

    const stepEvents = dispatchSpy.mock.calls.filter(
      ([evt]) => evt.type === "rfq-tour-set-step",
    );
    expect(stepEvents.length).toBeGreaterThan(0);
  });
});
