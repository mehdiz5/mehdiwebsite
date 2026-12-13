# Mehdi Zakaria Adjal

[Open the site](https://mehdiz5.github.io/mehdiwebsite/) · [Authoring guide](v2/README.md) · [Deployments](https://github.com/mehdiz5/mehdiwebsite/actions/workflows/deploy.yml)

## Publishing

1. Create or edit Markdown in [v2/content](v2/content). Use a lowercase filename and start with a title. Use `##` headings for the outline and fenced blocks for code.
2. Edit [profile.md](v2/profile.md) for the biography and profile links, or [cv.md](v2/cv.md) for experience, education and skills.
3. Commit and push to `main`. GitHub Actions builds the site and the PDF, checks its local links and publishes to GitHub Pages.

For example, put this in `v2/content/writing/ai/similarity.md` and remove the draft flag when ready.

````markdown
---
title: Comparing embeddings
draft: true
---

## Normalize each vector

```python
from math import hypot
length = hypot(3, 4)
```
````

A draft is hidden from the site. Anything pushed to this public repository remains readable on GitHub.

## Optional local preview

With Node 24 installed, run these commands once from the repository root.

```powershell
Set-Location v2
npm.cmd ci
npx.cmd playwright install chromium --only-shell
```

Then run `npm.cmd run dev` in `v2` and open the local URL shown in the terminal.

The previous Hugo source and its last published files are archived on the `old` and `old-pages` branches. Only `main` publishes.
