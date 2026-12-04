---
order: 5
title: Automated AI PR Reviewer
short: AI PR reviewer
category: Developer tooling · ING
year: Started Nov 2025
summary: A script that uses GitHub Copilot to generate structured feedback on Azure DevOps pull requests and posts it as review comments.
stack: [Azure DevOps, GitHub Copilot]
theme: lime
demo: false
links: []
---

## What I built

At ING, I built a script that retrieves pull request diffs through the Azure DevOps API, generates comments with GitHub Copilot, and posts them to the pull request.

I designed the prompts to be configurable so they could use the context of each change and return feedback in a consistent format. The project plan included integrating the reviewer into CI/CD.
