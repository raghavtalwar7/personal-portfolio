# Personal portfolio

`npm ci`, then `npm run dev`.

## Auto review, merge and deploy

Same setup as Scam-Detector. Do these once, in this order:

1. Enable the Codex GitHub connector's code review for this repository.
2. Settings → General → Pull Requests: allow squash merging and auto-merge.
3. Add an Actions secret `AUTOMERGE_TOKEN`: a fine-grained token for this repo with Contents and Pull requests read and write.
4. Merge the setup into `main`, then protect `main`: require a pull request and the `ci` and `codex-review` status checks.
5. In Render, choose New → Blueprint and pick this repository (skip if the site is already hosted elsewhere).

After that: push a branch, open a PR, CI and Codex review run, a clean review squash-merges it, and Render deploys.
