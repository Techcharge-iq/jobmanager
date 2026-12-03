# Changelog

Product releases use semantic version tags (`vMAJOR.MINOR.PATCH`). The current
major release is **V2.0** (`2.0.0`).

## V2.0.0 - 2026-12-03

### What's new since V1.0

- **Redesigned operations dashboard:** at-a-glance cards for total jobs, active
  work, priority work, and jobs waiting for invoices; revenue trends; job-status
  summaries; production pipeline; priority jobs; and recent jobs.
- **Refined menu bar and navigation:** compact top bar with searchable and
  reorderable workspace tabs, pin/close actions, command palette, new-job
  shortcut, invoice quick action, notifications, and profile access. Responsive
  dock and tab switcher improve navigation on smaller screens.
- **Expanded job workspaces:** dedicated board and table views with search and
  filters, plus focused job details with workflow progress, notes, approvals,
  production/delivery information, and history.
- **Improved session privacy:** per-user local tabs, user-isolated local job
  cache, and automatic portal lock after 15 minutes of inactivity with
  password re-authentication.
- **Windows desktop release:** bundled Electron app with sandboxed renderer
  settings, single-instance behavior, safe external links, remembered window
  bounds, configurable NSIS installation, and prompted in-app updates.
- **Consistent visual system:** custom dashboard cards and panels, updated
  status and KPI treatments, theme-aware styling, responsive layouts, and
  reduced-motion support.

Dashboard cards and panels are curated by the application and are not currently
user-configurable. Supabase remains responsible for authentication and
server-side access policies; local session/cache protections complement but do
not replace backend authorization.

### Compatibility

- The web build continues to use browser-history routing and writes to `dist/`.
- The Windows desktop build uses hash routing and writes to `dist-desktop/`.
- Existing Supabase schema, authentication rules, and server-side business
  workflows are retained.
