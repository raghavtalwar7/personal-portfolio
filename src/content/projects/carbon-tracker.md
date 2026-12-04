---
order: 3
title: ChatGPT Carbon Tracker
short: Carbon tracker
category: Sustainable software · Browser extension
year: "2025"
summary: An open-source browser extension that makes the estimated carbon footprint of a ChatGPT session visible.
stack: [JavaScript, Browser APIs, Sustainability]
theme: blue
links:
  - label: View source
    href: https://github.com/raghavtalwar7/Sustainable_plugin_ChatGPT
  - label: Chrome Web Store
    href: https://chromewebstore.google.com/detail/chatgpt-carbon-tracker/cclkbhgeajbcehglecbnhpchnfhpakdk
  - label: Read the project paper
    href: https://luiscruz.github.io/course_sustainableSE/2025/papers/g15_ChatGPT_Carbon_Tracker.pdf
---

## The problem

The environmental cost of an AI conversation is usually invisible to the person having it. Our TU Delft team built a browser extension that gives people an estimate while they use ChatGPT.

## How it works

The extension observes new messages in the browser and approximates token counts from their text. It applies assumptions about energy per token and grid carbon intensity to estimate emissions, then displays the running totals and everyday comparisons. The calculation runs locally. The result is a model-based estimate that depends on those assumptions.

The project paper reports feedback from eight volunteers who tried the extension and completed a short survey.

## My contribution

I co-authored the course paper with Konrad Barbers, Peiyan Liu, and Shalakhka R S, shared the launch, and maintain the public repository under my GitHub account. The extension is available on the Chrome Web Store.
