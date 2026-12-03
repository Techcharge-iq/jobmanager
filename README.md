# Job Order Management System

Job Order is a web and Windows desktop application for organizing job orders,
customers, approvals, assignments, invoicing, and operational reporting.
Developed by **Seyed Ussain Iqbal** and published under the **Amitynode** brand.

**Current release: V2.0 (`2.0.0`)**

## Features

- **Job order lifecycle:** track jobs from creation and approval through execution
  and invoicing, with role-based access for staff and administrators.
- **Offline-ready job access:** a local IndexedDB cache keeps previously synced
  job data available when the connection is interrupted; changes reconcile
  with Supabase when connectivity returns. Authentication and server operations
  require a network connection.
- **Live synchronization:** Supabase Realtime and delta sync keep connected
  clients current without reloading the full job list on every visit.
- **PDF and print workflows:** generate and print job-related documents.
- **Windows desktop application:** Electron packages the React app in a
  configurable NSIS installer with Start Menu and desktop shortcuts.
- **In-app updates:** packaged Windows users can download and install updates
  published through GitHub Releases.
- **Operational tools:** notifications, reports, customer records, and
  administration views.

## What's New in V2.0

V2.0 is a major dashboard and workflow refresh over V1.0:

- **Operational dashboard:** focused KPI cards for total jobs, active work,
  priority jobs, and work waiting for invoicing; revenue trends; job-status
  summaries; production pipeline; priority queues; and recent jobs.
- **Compact menu bar:** workspace tabs with pin, reorder, and close controls,
  global search/command palette, new-job action, invoice quick action,
  notifications, and profile access. A responsive navigation dock provides
  quick access to the main areas.
- **Job workspace:** board and table views, practical job filters, and focused
  job details with workflow progress, notes, and history.
- **Privacy and session safeguards:** local workspace tabs stay in the
  signed-in user's browser storage; the IndexedDB job cache is cleared and
  re-isolated when the active user changes; and the portal locks after
  inactivity and requires password re-authentication.
- **Desktop delivery:** a bundled Windows app with isolated Electron renderer
  settings, single-instance behavior, safe external-link handling, and
  prompted GitHub Release updates.

Dashboard cards and panels are purpose-built, data-driven views; their display
is not user-configurable. The app's authentication and server-side access
policies continue to be enforced by the configured Supabase project.

## Technology

- React 18, TypeScript, and Vite
- Tailwind CSS and shadcn/ui components
- Supabase for authentication, data, storage, and Realtime
- Dexie / IndexedDB for local job caching
- Electron and electron-builder for the Windows desktop app

## Getting Started

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- Access to the configured Supabase project for sign-in and server-backed data

### Install and run the web app

```bash
npm install
npm run dev
```

Vite starts the development server and prints its local URL in the terminal.

### Build the web app

```bash
npm run build
```

The production web build is written to `dist/`. To serve it locally:

```bash
npm run preview
```

### Build and run the desktop app

```bash
npm run build:desktop
npm run desktop:run
```

The desktop build is written to `dist-desktop/` and does not replace the web
build in `dist/`. To package a Windows NSIS installer on Windows:

```bash
npm run dist:win
```

For code signing, Windows release builds, and SmartScreen guidance, see
[BUILD-WINDOWS.md](./BUILD-WINDOWS.md).

### Supabase configuration

The Supabase client is currently configured in
[`src/integrations/supabase/client.ts`](./src/integrations/supabase/client.ts).
To connect a fork to a different Supabase project, update its client
configuration and apply the project's migrations. Never put a Supabase
service-role key in client-side code; use only a publishable/anonymous key.
Desktop signup redirects use the configured Supabase Site URL, so set that URL
to the deployed HTTPS web origin.

## Releases & Desktop Updates

The [Windows installer workflow](./.github/workflows/build-windows-exe.yml)
runs on `windows-latest` when a `v*` version tag is pushed. It builds the
desktop app, packages the Windows installer and updater metadata, and publishes
the installer assets to a GitHub Release with generated release notes and
installation steps.

The current release is **V2.0** (package version `2.0.0`, release tag
`v2.0.0`). The installer filename and Windows app title include the version.
For future releases, update the `version` in `package.json` to match the tag
(for example, version `2.0.1` with tag `v2.0.1`). The workflow can also be
started manually from GitHub Actions. Enter a version such as `2.0.0` or
`v2.0.0`; the workflow builds the selected branch commit and creates or updates
the matching lowercase `v`-prefixed tag and release. An uppercase `V` prefix
is normalized to lowercase.
In-app updates use the public GitHub Releases feed configured for this
repository. Configure the code-signing secrets described in
[BUILD-WINDOWS.md](./BUILD-WINDOWS.md) before distributing signed releases.

See [CHANGELOG.md](./CHANGELOG.md) for the V1.0-to-V2.0 release highlights.

## Project Layout

- `src/pages/` — application pages and route views
- `src/components/` — reusable UI and application components
- `src/data/` and `src/services/` — data operations and synchronization
- `src/lib/dexieDb.ts` — local IndexedDB cache
- `src/integrations/supabase/` — Supabase client and generated database types
- `supabase/` — database migrations and Edge Functions
- `electron/` — Electron main process
- `.github/workflows/` — release automation

## Author & License

**Developer / Author:** Seyed Ussain Iqbal

**Publisher / Brand:** Amitynode

**Copyright:** Copyright (c) 2026 Seyed Ussain Iqbal. All rights reserved.

This project is proprietary software. See the root [LICENSE](./LICENSE) file
for terms. Third-party dependencies remain subject to their respective
licenses.
