# Personal portfolio

`npm ci`, then `npm run dev`.

## Auto review and merge

Same setup as Scam-Detector. Do these once, in this order:

1. Enable the Codex GitHub connector's code review for this repository.
2. Settings → General → Pull Requests: allow squash merging and auto-merge.
3. Add an Actions secret `AUTOMERGE_TOKEN`: a fine-grained token for this repo with Contents and Pull requests read and write.
4. Merge the setup into `main`, then protect `main`: require a pull request and the `ci` and `codex-review` status checks.

## Production deployment

The [live portfolio](https://raghav-portfolio-i0ol.onrender.com) uses the `raghav-portfolio` static site on Render. GitHub Actions runs `ci` on every push to `main`. Render watches `main` and deploys after its checks pass. The Blueprint sets `PORTFOLIO_SITE_URL` so Astro uses the live origin for social preview URLs.

1. In the [existing Render service](https://dashboard.render.com/static/srv-dc9ekce1egvs738re0c0), verify that the branch is `main` and **Auto-Deploy** is **After CI Checks Pass**.
2. If the service is managed by a Blueprint, verify that it uses `render.yaml` from `main`. Before merging a change to that file, set the Blueprint's **Auto Sync** to **No** so Render waits for you to apply the configuration. After CI passes on `main`, click **Manual Sync**. Source changes still deploy automatically after CI passes. [Render Blueprint settings](https://render.com/docs/infrastructure-as-code)
3. If the service is configured directly in the dashboard, set **After CI Checks Pass** under **Settings** and add `PORTFOLIO_SITE_URL=https://raghav-portfolio-i0ol.onrender.com` under **Environment**. Choose **Save only** to pick up the value on the next checked deploy, or **Save, rebuild, and deploy** once the current `main` commit has passed CI. [Render environment settings](https://render.com/docs/configure-environment-variables#in-the-render-dashboard)
