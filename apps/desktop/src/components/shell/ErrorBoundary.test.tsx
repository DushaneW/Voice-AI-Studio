// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

afterEach(cleanup);

let explode = true;
function Fragile() {
  if (explode) throw new Error("boom");
  return <p>content</p>;
}

it("shows a recoverable error instead of unmounting the app", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  explode = true;
  const props = {
    title: "Something went wrong",
    detail: "detail",
    retryLabel: "Try again",
  };
  const view = render(
    <ErrorBoundary {...props} resetKey="a">
      <Fragile />
    </ErrorBoundary>,
  );
  expect(screen.getByRole("alert").textContent).toContain(
    "Something went wrong",
  );
  explode = false;
  fireEvent.click(screen.getByText("Try again"));
  expect(screen.getByText("content")).toBeTruthy();

  explode = true;
  view.rerender(
    <ErrorBoundary {...props} resetKey="b">
      <Fragile />
    </ErrorBoundary>,
  );
  expect(screen.getByRole("alert")).toBeTruthy();
  explode = false;
  view.rerender(
    <ErrorBoundary {...props} resetKey="c">
      <Fragile />
    </ErrorBoundary>,
  );
  expect(screen.getByText("content")).toBeTruthy();
});
