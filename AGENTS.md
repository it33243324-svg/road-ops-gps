# KPMAP environments

## 最重要のユーザー指定

今後の機能追加・仕様変更・不具合修正・テストは、まずテスト環境のみで実施する。
「実装して」「修正して」だけでは本番への公開許可に含めない。
本番環境へ反映するのは、確認済みの変更についてユーザーから明確に
「本番へ反映して」と依頼されたときだけ。この方針は今後の作業にも継続して適用する。

- `https://kpmap.vercel.app/` is the live production site shared with other users.
- Production uses GitHub branch `main` in `it33243324-svg/road-ops-gps` and Vercel project `kpmap` (`prj_dJXY9xyY148xUbbaLrP5ctbDjF6u`).
- `https://kpmap-test.vercel.app/` is the persistent test site, assigned only to branch `staging` in the same project.
- Make ordinary feature, specification, performance, and bug-fix changes on `staging` (or a feature branch merged into `staging`). Deploy and verify there first. A request to change or test KPMAP defaults to the test environment.
- Do not push or merge to `main`, promote a deployment to production, or reassign the production domain until the user explicitly requests a production release of the reviewed change.
- Keep test domains assigned to `staging`; do not alter the production domain or disable project-wide deployment protection to make testing easier.
- Read `DEPLOY.md` before releasing. Build steps mutate the tracked `build.mjs`; restore that file from the current commit after a build and exclude generated `dist/` and `node_modules/` from commits.
