import { expect, it } from "vitest";
import { demoOverrides, demoRequest } from "./demo";
import type { Project, Settings } from "../types/domain";

it("serves sample projects and keeps settings writes in memory", async () => {
  const projects = await demoRequest<Project[]>("GET", "/v1/projects");
  expect(projects.length).toBeGreaterThan(0);
  const saved = await demoRequest<Settings>("PUT", "/v1/settings", {
    language: "pl",
    workspace: "jobs",
    inspector: false,
  });
  expect(saved.language).toBe("pl");
  const read = await demoRequest<Settings>("GET", "/v1/settings");
  expect(read.workspace).toBe("jobs");
});

it("creates projects and answers unknown reads with an empty list", async () => {
  const created = await demoRequest<Project>("POST", "/v1/projects", {
    name: "New",
  });
  expect(created.name).toBe("New");
  expect(await demoRequest("GET", "/v1/unknown")).toEqual([]);
});

it("reads screenshot presets from the query string and ignores junk", () => {
  expect(
    demoOverrides("?theme=light&accent=violet&page=settings&lang=pl"),
  ).toEqual({
    theme: "light",
    accent: "violet",
    workspace: "settings",
    language: "pl",
  });
  expect(demoOverrides("?theme=neon&accent=x&lang=de")).toEqual({});
});
