# Building and distributing Job Order for Windows

The desktop app bundles the Vite build inside Electron. The normal web build and
deployment remain separate and unchanged.

## Local build and test

Use Node.js 20.19+ or 22.12+ and npm:

```powershell
npm ci
npm run build       # existing web build
npm run build:desktop
npm run desktop:run # builds the desktop assets and opens Electron
npm run dist:win    # creates the NSIS installer
```

The installer and update metadata are written to `release/`. Version `2.0.0`
is displayed as **V2.0** in the desktop app title and in the setup filename
(`Job Order Management System Setup v2.0.0.exe`). The NSIS wizard
allows the user to select an install directory and creates Start Menu and
desktop shortcuts. Uninstalling removes the application but preserves its
user-data directory.

The desktop build writes to `dist-desktop/`, leaving the web `dist/` output
untouched. It uses hash-based routes and relative asset URLs so it works from
the packaged app files; the web build continues to use browser-history routes.
Supabase email signup in the desktop build uses the Supabase project's
configured Site URL instead of a `file://` redirect. Set that Site URL and its
allowed redirect URLs to the deployed HTTPS web origin. Desktop login still
requires network access to Supabase; the existing local job cache remains
available according to the app's existing offline behavior.

## GitHub Releases and in-app updates

The updater is configured for public GitHub Releases in
`iqbalussain/jobmanager`. The current major release is V2.0 (version `2.0.0`,
tag `v2.0.0`). Push a version tag such as `v2.0.1`; the Windows
workflow builds the installer and publishes the `.exe`, `.blockmap`, and
`latest.yml` assets. To run it manually, use **Actions → Build Windows
installer**, enter a version such as `2.0.0` or `v2.0.0`, and dispatch the
workflow from the branch or commit you want to release. It builds that
selected commit and creates or updates the matching lowercase `v`-prefixed
Git tag and release. An uppercase `V` prefix is accepted and normalized.
Before each release, bump `version` in `package.json` so it exactly matches
the `v`-prefixed tag; the workflow checks this to prevent releases that the
updater would consider the same or an older version.

See [CHANGELOG.md](./CHANGELOG.md) for the V1.0-to-V2.0 changes included in
this release.

Packaged users are prompted when a release is available, then can choose to
download and restart to install it. Do not remove `latest.yml` or the matching
blockmap and installer assets from a release. The repository must be public for
unauthenticated client updates. For a private repository, use an authenticated
update feed rather than embedding a GitHub token in the application.
Configure code signing before distributing the first release; the updater
verifies the configured publisher on downloaded Windows installers.

`Amitynode Downloader` can consume the same release installer and
`latest.yml` assets. Keep the release tag and package version aligned for
predictable update behavior.

## Code signing for Windows trust

An unsigned installer can display "Unknown publisher" and may receive a
SmartScreen reputation warning. Configure a trusted Windows Authenticode code
signing certificate in CI; signing identifies the publisher but does not
guarantee that SmartScreen warnings disappear immediately. The certificate's
publisher name should match the configured `win.signtoolOptions.publisherName` in
`package.json`.

The installer metadata credits Seyed Ussain Iqbal and uses the Amitynode
publisher brand. The configured publisher name is `Amitynode`; use a
certificate whose publisher subject matches that name, or update the builder
setting and this guidance to match the certificate before releasing signed
updates.

In the repository's **Settings -> Secrets and variables -> Actions**, add:

- `WINDOWS_CERTIFICATE_BASE64`: the base64-encoded PFX certificate file.
- `WINDOWS_CERTIFICATE_PASSWORD`: its password.

For example, encode the PFX locally with PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("amitynode-codesign.pfx"))
```

Store only the output in the GitHub secret; do not commit the PFX, password, or
base64 value. The workflow writes the certificate into the runner's temporary
directory and passes it to electron-builder using `WIN_CSC_LINK` and
`WIN_CSC_KEY_PASSWORD`. If the secrets are not configured, it builds an
unsigned installer. Never disable update signature verification to work around
a signing mismatch.

## Microsoft Defender false-positive submissions

First verify the downloaded installer came from the expected release and check
its SHA-256 hash. If Microsoft Defender still detects a clean build, submit the
file for analysis through
[Microsoft Security Intelligence file submission](https://www.microsoft.com/en-us/wdsi/filesubmission)
and select the false-positive option. Include the detection name, product
version, release URL, and signing-certificate details if signed. Do not ask
users to disable Defender or exclude the installer from scanning.

The app uses normal Electron packaging and does not use obfuscators,
self-modifying packers, registry hooks, or hidden background startup behavior.
