---
order: 1
title: Breaking Dependency Updates
short: Dependency updates
category: Developer tooling · MSc thesis
year: "2026"
summary: Measuring what breaking updates cost maintainers and exploring when automated repair can help.
stack: [Java, Empirical research, LLMs]
theme: lime
links:
  - label: Read the thesis
    href: https://repository.tudelft.nl/file/File_880dffbe-13ad-4007-b4ad-34cc42ba554d?preview=1
  - label: Thesis code on Zenodo
    href: https://zenodo.org/records/20571314
---

## The problem

A routine library upgrade can turn into a coordinated code change when a dependency removes or reshapes an API. For my TU Delft master’s thesis, I studied how much work those breaking updates introduce and when automated repair can help.

## The approach

I assembled and analyzed 54 dependency-update pull requests from Java repositories, drawing on open-source and industrial examples. I compared the code changes and discussion associated with breaking and non-breaking updates. I also evaluated a multi-stage repair system that gives a language model access to decompiled library code to inspect the new API.

## What I found

Breaking updates changed 3.4 times as many lines as non-breaking updates in the study and drew more discussion. On the BuMP benchmark, the repair system passed the test suite in 73.6% of cases with access to dependency sources and 35.0% without it. A prior published approach reached 23.0%. In a separate evaluation across 27 open-source Java projects, 51.9% compiled after repair.

API context helped with mechanical changes such as adjusting imports and method signatures. Repairs that required coordinated changes across files remained harder.
