# KPMAP environments

- `https://kpmap.vercel.app/` is the live production site shared with other users.
- Production uses GitHub branch `main` in `it33243324-svg/road-ops-gps` and Vercel project `kpmap` (`prj_dJXY9xyY148xUbbaLrP5ctbDjF6u`).
- `https://kpmap-test.vercel.app/` is the persistent test site, assigned only to branch `staging` in the same project.
- Make ordinary feature, specification, performance, and bug-fix changes on `staging` (or a feature branch merged into `staging`). Deploy and verify there first. A request to change or test KPMAP defaults to the test environment.
- Do not push or merge to `main`, promote a deployment to production, or reassign the production domain until the user explicitly requests a production release of the reviewed change.
- Keep test domains assigned to `staging`; do not alter the production domain or disable project-wide deployment protection to make testing easier.
- Read `DEPLOY.md` before releasing. Build steps mutate the tracked `build.mjs`; restore that file from the current commit after a build and exclude generated `dist/` and `node_modules/` from commits.
