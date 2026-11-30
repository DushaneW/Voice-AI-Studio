import { expect, it } from "vitest";
import { autoCast, parseScript, speakers } from "./dialogue";

it("parses speakers, continuations, comments and narration", () => {
  const lines = parseScript(
    [
      "Once upon a time.",
      "# stage direction",
      "",
      "Anna: Hello there!",
      "  How are you?",
      "Ben： Fine, thanks: really.",
      "See https://example.com for more",
    ].join("\n"),
  );
  expect(lines).toEqual([
    { speaker: "Narrator", text: "Once upon a time." },
    { speaker: "Anna", text: "Hello there! How are you?" },
    {
      speaker: "Ben",
      text: "Fine, thanks: really. See https://example.com for more",
    },
  ]);
  expect(speakers(lines)).toEqual(["Narrator", "Anna", "Ben"]);
});

it("casts distinct voices and keeps existing choices", () => {
  expect(autoCast(["A", "B"], ["v1", "v2", "v3"])).toEqual({
    A: "v1",
    B: "v2",
  });
  expect(autoCast(["A", "B"], ["v1", "v2"], { B: "v1" })).toEqual({
    A: "v2",
    B: "v1",
  });
  expect(autoCast(["A", "B", "C"], ["v1"])).toEqual({
    A: "v1",
    B: "v1",
    C: "v1",
  });
});
