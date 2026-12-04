---
order: 2
title: Second Look
short: Scam detector
category: AI safety tool · Web app and Telegram bot
year: "2026"
summary: Checks a message or screenshot for signs of a scam, explains what it found, and suggests what to do next.
stack: [Python, FastAPI, LLMs, Telegram]
theme: sun
links:
  - label: Open the live app
    href: https://second-look-1lk5.onrender.com
  - label: Try the Telegram bot
    href: https://t.me/Secondlook_scamcheck_bot
  - label: View source
    href: https://github.com/raghavtalwar7/Scam-Detector
---

## The problem

Scam messages imitate couriers, banks and payment apps, and push people to act before they think. Second Look gives them a quick second opinion in plain words.

## How it works

A web page and a Telegram bot share one detector that combines local rules with optional model analysis. It reads screenshots, checks public links, replies in several Indian and European languages, and can alert a trusted guardian when a message looks like a likely scam.

## Results

The latest hybrid evaluation covered 621 labelled messages from public datasets and generated examples. On the 300 public-dataset messages, it warned on 147 of 150 scams and 1 of 150 legitimate messages. Results on generated examples describe performance on those examples only.

## How it was built

The project was built with Codex in small pull requests, with automated tests, Codex code review gating auto-merge, and a weekly phishing evaluation.
