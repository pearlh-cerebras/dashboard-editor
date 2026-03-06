export interface DashboardConfig {
  id: string;
  name: string;
  description: string;
  repo: string; // "owner/repo"
  branch: string;
  path: string; // path within repo to the dashboard files
}

export const dashboards: DashboardConfig[] = [
  {
    id: "sample",
    name: "Sample Dashboard",
    description: "A sample analytics dashboard",
    repo: "Pearl-Hulbert/sample-dashboard",
    branch: "main",
    path: "",
  },
];

export function getDashboard(id: string): DashboardConfig | undefined {
  return dashboards.find((d) => d.id === id);
}
