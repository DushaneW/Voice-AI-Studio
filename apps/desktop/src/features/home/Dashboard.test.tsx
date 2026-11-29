// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Dashboard, dashboardStats } from "./Dashboard";
import type { Asset, Job } from "../../types/domain";

afterEach(cleanup);

const asset = (duration: number) =>
  ({ id: String(duration), project_id: "p", duration }) as Asset;
const job = (id: string, state: Job["state"], created: string) =>
  ({
    id,
    kind: "analyze",
    state,
    created,
    progress: null,
    error: null,
    project_id: "p",
    asset_id: null,
    result: null,
  }) as Job;

it("summarises projects, audio and jobs", () => {
  expect(
    dashboardStats(
      [],
      [asset(30), asset(45.5)],
      [
        job("a", "running", "1"),
        job("b", "queued", "2"),
        job("c", "failed", "3"),
        job("d", "completed", "4"),
      ],
    ),
  ).toEqual({ projects: 0, audioSeconds: 75.5, activeJobs: 2, failedJobs: 1 });
});

it("shows newest jobs first and routes tiles and actions", () => {
  const onNavigate = vi.fn();
  const onOpenJob = vi.fn();
  const onNewProject = vi.fn();
  render(
    <Dashboard
      projects={[]}
      assets={[asset(75)]}
      jobs={[
        job("old", "completed", "2026-01-01T00:00:00Z"),
        job("new", "failed", "2026-02-01T00:00:00Z"),
      ]}
      report={null}
      ready
      locale="en"
      t={(key) => key}
      onNavigate={onNavigate}
      onNewProject={onNewProject}
      onOpenJob={onOpenJob}
    />,
  );
  expect(screen.getByText("1:15")).toBeTruthy();
  const rows = screen.getAllByRole("listitem");
  expect(rows[0].textContent).toContain("failed");
  fireEvent.click(rows[0].querySelector("button")!);
  expect(onOpenJob).toHaveBeenCalledWith("new");
  fireEvent.click(screen.getByRole("button", { name: /activeJobs/ }));
  expect(onNavigate).toHaveBeenCalledWith("jobs");
  fireEvent.click(screen.getByRole("button", { name: "newProject" }));
  expect(onNewProject).toHaveBeenCalledOnce();
});
