// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TIGHTEN_DEFAULTS, TightenPanel } from "./TightenPanel";

afterEach(cleanup);

it("submits options and never keeps more than the minimum pause", () => {
  const onSubmit = vi.fn();
  render(
    <TightenPanel
      t={(key) => key}
      disabled={false}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByRole("slider", { name: "pauseToKeep" }), {
    target: { value: "0.6" },
  });
  fireEvent.change(screen.getByRole("slider", { name: "minimumPause" }), {
    target: { value: "0.4" },
  });
  fireEvent.click(screen.getByRole("button", { name: "createTightenedCopy" }));
  expect(onSubmit).toHaveBeenCalledWith({
    threshold_db: TIGHTEN_DEFAULTS.threshold_db,
    min_silence: 0.4,
    keep: 0.4,
  });
});
