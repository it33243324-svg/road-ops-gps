# KPMAP deployment

| Purpose | URL | Git branch | Vercel target |
| --- | --- | --- | --- |
| Production, shared with users | https://kpmap.vercel.app/ | `main` | `production` |
| Ongoing development and testing | https://kpmap-test.vercel.app/ | `staging` | `preview` |

Repository: `it33243324-svg/road-ops-gps`.
Both environments use Vercel project `kpmap` (`prj_dJXY9xyY148xUbbaLrP5ctbDjF6u`)
in team `team_tLBYSih1AWkXB7rpjjLmMFOa`.
The test domain has `gitBranch: staging`; production domains retain their existing configuration.
Each deployment runs its own traffic API. Traffic requests are read-only and use the same live upstream source; this is not simulated traffic data.
Browser storage and location permission are separate because the two sites have different origins. The traffic log is available on the test site; production does not load or write the traffic log.

## Normal changes

1. Fetch the latest remote branches and start from `staging`. Use a separate worktree when the production checkout is present.
2. Implement and build with `npm run build`. For the local test identity, use `KPMAP_ENV=test npm run build`.
3. Restore `build.mjs` from the current commit after every build; do not commit generated output or dependencies.
4. Run the relevant tests and `node tests/environment.test.cjs`. Push only to `staging` with an expected-head lease.
5. Check the READY preview for that exact commit, its test-domain alias, the UI, map/KP/slider, and `/api/traffic`. Recheck that production still serves its previous commit.

`environment_patch.mjs` runs at the end of the build. `VERCEL_ENV=preview`
adds a large fixed amber/orange test badge (also inside native fullscreen),
the tab/installed-app name, and search-engine exclusion. The badge ignores
pointer events so map gestures and controls continue to receive input. Its
44 px desktop / 32 px phone text (28 px on narrow phones) stays readable while
a slow halo and passing sheen identify the test site. Reduced-motion mode
disables those effects; the badge does not move or blink.
Production omits test branding and comparison pages ending in `-preview.html` or `-lab.html`. Ordinary local builds retain comparison pages without test branding. `KPMAP_ENV=test`
enables the same test identity for local checks. Vercel also has this non-secret
variable scoped only to Preview / `staging`; Production has no such override.
No secret values are embedded.

## Production release

Release only after the user requests production publication of the reviewed change.
Fetch `main` and `staging`, inspect the complete diff, resolve conflicts without
overwriting unrelated changes, and run the required tests. Merge the reviewed
revision into `main` using an expected-head lease. A `main` push automatically
deploys production; a `staging` push never updates the production domain.
Verify the exact production deployment and live URL after release.
The environment patch automatically omits all test branding in production.
Do not point the production domain at an unreviewed preview build.

## Access

The existing project deployment-protection settings remain in force. Preview
access may require the owner's Vercel account; use an authorized share link if
needed, rather than disabling protection across the project.

## Display version

The logo shows `Ver.<number>-β`, with one decimal place and no date or commit
hash. Starting with `Ver.11.1-β`, increase `number` in `app-version.json` by
**0.1** once per user-facing release (not for each local test build or rebuild).
For example: `11.1 → 11.2 → … → 11.9 → 12.0`. Do not renumber earlier releases.
Use `Math.round(previousNumber * 10 + 1) / 10` when computing the next value
so floating-point rounding never produces extra decimal digits.
`dist/version.json` retains build provenance for deployment verification.
