import { expect, it } from "vitest";
import { demoRequest } from "./demo";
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
