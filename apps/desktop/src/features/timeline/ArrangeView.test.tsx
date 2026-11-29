// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ArrangeView } from "./ArrangeView";
import type { Asset } from "../../types/domain";

afterEach(cleanup);

const track = (id: string, extra = {}) => ({
  id,
  name: id.toUpperCase(),
  muted: false,
  solo: false,
  locked: false,
  visible: true,
  ...extra,
});
const clip = {
  asset_id: "a",
  track_id: "one",
  offset: 4,
  trim_start: 0,
  trim_end: 2,
  gain: 2,
  fade_in: 0,
  fade_out: 0,
};

function setup(overrides = {}) {
  const props = {
    tracks: [track("one"), track("two", { locked: true })],
    clips: [clip, { ...clip, track_id: "two" }],
    assets: [{ id: "a", name: "voice.wav", duration: 10 } as Asset],
    markers: [{ id: "m", time: 3, label: "Intro" }],
    cursor: 0,
    zoom: 40,
    snap: false,
    selected: null,
    disabled: false,
    t: (key: string) => key,
    onSelect: vi.fn(),
    onClipChange: vi.fn(),
    onSeek: vi.fn(),
    onZoom: vi.fn(),
    onTrackChange: vi.fn(),
    onMarkerSeek: vi.fn(),
    ...overrides,
  };
  render(<ArrangeView {...props} />);
  return props;
}

it("places clips by time and shows gain in decibels", () => {
  setup();
  const [first] = screen.getAllByRole("button", { name: /voice\.wav/ });
  expect(first.style.left).toBe("160px");
  expect(first.style.width).toBe("80px");
  expect(first.textContent).toContain("+6.0 dB");
});

it("nudges clips with arrow keys but not on locked tracks", () => {
  const props = setup();
  const [first, locked] = screen.getAllByRole("button", { name: /voice\.wav/ });
  fireEvent.keyDown(first, { key: "ArrowRight", shiftKey: true });
  expect(props.onClipChange).toHaveBeenCalledWith(
    0,
    expect.objectContaining({ offset: 6 }),
  );
  fireEvent.keyDown(locked, { key: "ArrowRight" });
  expect(props.onClipChange).toHaveBeenCalledTimes(1);
});

it("toggles mute and solo and seeks from the ruler and markers", () => {
  const props = setup({ cursor: 1 });
  fireEvent.click(screen.getByRole("button", { name: "muted: ONE" }));
  expect(props.onTrackChange).toHaveBeenCalledWith("one", { muted: true });
  fireEvent.click(screen.getByRole("button", { name: "solo: TWO" }));
  expect(props.onTrackChange).toHaveBeenCalledWith("two", { solo: true });
  const ruler = screen.getByRole("slider");
  fireEvent.keyDown(ruler, { key: "ArrowRight", shiftKey: true });
  expect(props.onSeek).toHaveBeenCalledWith(3);
  fireEvent.keyDown(ruler, { key: "Home" });
  expect(props.onSeek).toHaveBeenCalledWith(0);
  fireEvent.click(screen.getByRole("button", { name: "Intro" }));
  expect(props.onMarkerSeek).toHaveBeenCalledWith(
    expect.objectContaining({ id: "m" }),
  );
});

it("zooms with Ctrl + wheel", () => {
  const props = setup();
  const scroller = document.querySelector(".arrange-scroll")!;
  fireEvent.wheel(scroller, { deltaY: -100, ctrlKey: true });
  expect(props.onZoom).toHaveBeenCalledWith(46);
  fireEvent.wheel(scroller, { deltaY: -100 });
  expect(props.onZoom).toHaveBeenCalledTimes(1);
});
