// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it } from "vitest";
import { Modal } from "./Modal";

beforeAll(() => {
  // jsdom lacks showModal; emulate the browser moving focus to the first button.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
    this.querySelector("button")?.focus();
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);

it("focuses the first text field instead of the close button", () => {
  render(
    <Modal title="Palette" closeLabel="Close" onClose={() => {}}>
      <input aria-label="Search" />
    </Modal>,
  );
  expect(document.activeElement).toBe(screen.getByLabelText("Search"));
});

it("keeps focus on the close button when there is no field", () => {
  render(
    <Modal title="About" closeLabel="Close" onClose={() => {}}>
      <p>Info</p>
    </Modal>,
  );
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Close" }),
  );
});
