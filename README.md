# Mehdi Zakaria Adjal

[Live site](https://mehdiz5.github.io/mehdiwebsite/) · [Authoring guide](v2/README.md) · [Deployment history](https://github.com/mehdiz5/mehdiwebsite/actions/workflows/deploy.yml)

**Publish by editing Markdown and pushing to `main`.** GitHub Actions builds the pages, updates navigation and search, generates the CV PDF and checks local links before deploying.

## Where to make a change

| I want to… | Edit or create | Example |
| --- | --- | --- |
| Change my headline, homepage links or About text | [v2/profile.md](v2/profile.md) | [Profile fields](v2/README.md#profile-and-cv) |
| Add a job, degree or skill | [v2/cv.md](v2/cv.md) | [CV and PDF](v2/README.md#profile-and-cv) |
| Add a publication | [v2/content/research/](v2/content/research/) | [ECIR paper](v2/content/research/hhnet.md) |
| Feature a paper on the homepage | Change its `priority` | [Ordering](v2/README.md#ordering-and-visibility) |
| Add a project | [v2/content/projects/](v2/content/projects/) | [RotNet](v2/content/projects/rotnet.md) |
| Publish a blog post | [v2/content/writing/](v2/content/writing/) under a topic | [Article template](v2/README.md#writing) |
| Start a course or add a chapter | [v2/content/courses/](v2/content/courses/) under a course name | [Course guide and draft settings](#create-or-update-a-course) |
| Write a local reference note | [v2/content/knowledge/](v2/content/knowledge/) under a topic | [Documentation layout](v2/README.md#knowledge) |
| Add an image or download | [v2/public/](v2/public/) | [Links and images](v2/README.md#links-images-and-code) |

## Create or update a course

**To publish a normal course, leave out both `draft` and `sample`.** If you're working locally, you can preview it before you push. The live site only changes after a commit reaches `main` and GitHub Pages deploys it.

| What you want | What to put between the `---` lines |
| --- | --- |
| See the course locally while you write | Omit both flags. Keep your changes local until you're ready. |
| Push an unfinished course but hide it from the website | Put `draft: true` in the course’s `index.md`. This hides all its chapters, even locally. |
| Keep the course live while you write one chapter | Put `draft: true` only in the unfinished chapter if you plan to push it. |
| Publish the course or chapter | Remove `draft: true` from the page and make sure the overview is visible. |
| Show an example with a **Sample** label | Use `sample: true`. Visitors can read it. |

**For example**, [Agentic Memory](v2/content/courses/agentic-memory/) has an [overview](v2/content/courses/agentic-memory/index.md) and eight numbered chapter files. To add chapter 9, create `09-multi-agent-memory.md` in that same folder. Leave `index.md` alone. The site updates the chapter count and navigation for you.

[Follow the course guide](v2/README.md#courses) for copyable files, a chapter 9 walkthrough, local preview, downloads and publishing from GitHub or PowerShell.

**A draft is still public on GitHub if you push it.** Files under `v2/public/` also get deployed even if the course is hidden. Keep private material outside the public repository.

## Publish a post

1. Open [Writing](v2/content/writing/), choose a topic, then use **Add file → Create new file** on GitHub. You can also create the file locally. Use a lowercase name such as `attention-scores.md`.
2. Copy the example below, replace the text and remove `draft: true` when ready.
3. Commit to `main` on GitHub or push your local commit. Check the latest [Publish Astro run](https://github.com/mehdiz5/mehdiwebsite/actions/workflows/deploy.yml) and open [Writing](https://mehdiz5.github.io/mehdiwebsite/writing/).

```markdown
---
title: "How attention scores change with dimension"
date: 2026-12-13
tags: [Attention, Transformers]
draft: true
---

Start with the question you want to answer.

## A worked example

Write the first section here.
```

**Visibility matters.** Drafts stay out of the rendered site. Knowledge is available in the local preview only. Files committed to this public repository remain readable on GitHub. Keep private notes, data and credentials out of Git.

## Preview and publish from PowerShell

Start in `C:\Users\mzz30\Desktop\portfolio\mehdiwebsite`. Check `git status` first. Save work on the current branch before switching. On a fresh checkout with Node 24, install the tools once.

```powershell
git switch main
git pull --ff-only
Set-Location v2
npm.cmd ci
npx.cmd playwright install chromium --only-shell
```

For everyday previews, run `npm.cmd run dev` from `v2`. Open the address printed in the terminal. Save any Markdown file to refresh. Stop with Ctrl+C.

For example, from the repository root, publish one new article with these commands. Use the actual filename you created.

```powershell
git branch --show-current
git status --short
git add -- v2/content/writing/ai/attention-scores.md
git diff --cached
git commit -m "Write about attention scores"
git push origin main
```

Check that the branch is `main` before committing. Stage any new image files too. The Quarto experiment lives on the separate local branch `feature/quarto-local`. Its Python examples stay out of the public build.

See the [authoring guide](v2/README.md) for copyable templates, chapter ordering, Arabic posts, troubleshooting and project structure. The previous Hugo source and output are archived on `old` and `old-pages`.
