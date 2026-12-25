# Authoring guide

[Publish from GitHub or PowerShell](../README.md) · [Writing](#writing) · [Courses](#courses) · [Knowledge](#knowledge) · [Papers](#publications) · [Projects](#projects) · [Profile and CV](#profile-and-cv) · [Troubleshooting](#troubleshooting)

All paths here start inside `v2/`. For routine updates, edit Markdown and the files it links to. The homepage, course cards, search results, lists and CV are generated from those files.

```text
v2/
├── profile.md                     Homepage, profile links and About
├── cv.md                          Experience, education and skills
├── content/
│   ├── research/hhnet.md          Publication and CV entry
│   ├── projects/rotnet.md         Project and optional CV entry
│   ├── writing/ai/                Blog posts grouped by topic
│   ├── courses/representation-learning/   Hidden draft
│   │   ├── index.md               Cover text and course overview
│   │   ├── 01-linear-probe.md     First chapter
│   │   ├── 02-baselines.md
│   │   └── 03-evaluation.md
│   └── knowledge/mathematics/     Local documentation
├── public/                        Public images, downloads and fonts
├── src/                           Astro templates, components and styles
├── scripts/                       Build, artwork and PDF tools
└── tests/                         Browser checks
```

## Writing

Create `content/writing/ai/attention-scores.md`. Start a new topic by creating a folder under `writing/`. The URL follows the file path, here `/writing/ai/attention-scores/`.

```markdown
---
title: "Attention scores: a visual explanation"
description: How the number of dimensions changes a dot product.
date: 2026-12-13
tags: [Attention, Transformers]
lang: en
draft: true
---

Write the opening paragraph here.

## First observation

Add your evidence.

## What to try next

Give the reader a question to explore.
```

The block between the two `---` lines is YAML. Only `title` is required. Quote titles containing a colon. Use UTF-8, spaces for indentation and lowercase filenames with hyphens. Start sections at `##`. Two or more such headings create an outline. Use `lang: fr` for French or `lang: ar` for Arabic with right-to-left text. The navigation remains in English.

The folder supplies the category. Use `category` to override it, or `label` for a custom listing label. Search matches titles, sections, descriptions, tags and labels. Add useful synonyms as tags.

## Courses

**For a real course, leave out both `draft` and `sample` by default.** Write and preview locally. Push when you're ready. You can also commit unfinished work to GitHub and hide it from the site with `draft: true`.

### Which flag should I use?

The lines between the two `---` markers at the top of a Markdown file are its settings, also called *front matter*. Only `title` is required.

| In `index.md` | In a chapter file | What the local preview and the next deployment show |
| --- | --- | --- |
| No flags | No flags | The course and chapter are visible. |
| `draft: true` | No flags or `draft: false` | The entire course is hidden. A chapter cannot override this. |
| No flags | `draft: true` | Only this chapter is hidden. The rest of the course stays visible. |
| `draft: true` | `draft: true` | Everything is hidden. Removing the overview flag later still leaves this chapter hidden. |
| `sample: true` | `sample: true` | The course and chapter are visible as examples. |

- **`draft` controls visibility.** A draft has no generated page and won't appear in search or the curriculum. Even drafts need valid settings because the build reads them.
- **`sample` adds a visible label.** It doesn't hide anything. Remove `sample: true` from each file you copy for a regular course.
- **When both are set, `draft` wins.** [Representation learning](content/courses/representation-learning/index.md) has both `sample: true` and `draft: true` on its overview. All three chapters are hidden. Remove only `draft: true` to bring it back as a visible sample.
- **Both default to `false`.** The line `sample: false` in Agentic Memory is optional. Write `true` or `false` without quotes. A typo like `fasle` or a string like `"false"` can break the build.

**A draft is still readable on GitHub if you push it.** Everything under `public/` also gets deployed, including notebooks and slides linked only from a draft. Keep private material outside this public repository.

### Start a new course

One course is one folder. From the repository root the first file is `v2/content/courses/optimization/index.md`. Paths below start inside `v2/`.

```text
content/courses/optimization/
├── index.md              Course overview and card
├── 01-gradients.md       Visible first chapter
└── 02-learning-rate.md   Unfinished second chapter
```

On GitHub, open [the courses folder](content/courses/) and choose **Add file → Create new file**. Enter `optimization/index.md` to create the folder and its first file together. Locally, create the same folder and files in your editor.

**1. Create `index.md`.** Copy the whole block including the `---` lines. This example is visible so you can preview it immediately. If you're committing files one at a time directly to `main` on GitHub, add `draft: true` under the title until the first chapter is ready.

```markdown
---
title: "Optimization"
description: "Choose a learning rate by watching gradient descent succeed and fail."
label: "Intermediate / 2 hours"
tags: [Python, Machine learning]
---

We'll start with a single number and try to make its square as small as possible.

**Before you start**, you'll need basic Python and derivatives.
```

**2. Create `01-gradients.md` beside it.** The title becomes the page heading. Start sections at `##`. Two or more `##` headings create an outline.

````markdown
---
title: "What does the gradient tell us?"
label: "Optimization / 60 min"
---

If x starts at 3, which way should we move to make its square smaller?

## Try one update

```python
x = 3.0
x = x - 0.1 * (2 * x)
print(x)
```

## Exercise

Try a learning rate of 1.1. What happens to the square of x?
````

**3. Start `02-learning-rate.md` as a draft.** You can push this file while readers work through chapter 1.

```markdown
---
title: "How large should the next step be?"
draft: true
---

Compare three learning rates on the same starting point.
```

With the overview visible, you should see **Optimization with one chapter**. To show chapter 2, delete just the `draft: true` line in `02-learning-rate.md`. Keep both `---` lines. If you also marked the overview as a draft, remove that flag too.

### Add chapter 9 to Agentic Memory

The [existing course](content/courses/agentic-memory/) already has an overview. Leave it visible so the eight published chapters stay online.

Create `content/courses/agentic-memory/09-multi-agent-memory.md`. Here's a proposed chapter you can copy.

```markdown
---
title: "Can two agents share a memory?"
label: "Agentic Memory / 60 min"
draft: true
---

One agent found a fix for a failing build. What should another agent check before reusing it?
```

1. With this flag in place the course still shows eight chapters. The new chapter has no preview page.
2. To read chapter 9 locally, delete the flag on your computer and save. You should see nine chapters and a **Next** link at the end of chapter 8.
3. If the chapter needs more work, keep the file local or restore `draft: true` before pushing it. If it's ready, publish without the flag.
4. Update the duration in the overview's `label` and any hand-written timetable if the course is now longer. Astro updates the curriculum, chapter numbers and navigation automatically. Hand-written tables and downloadable files need manual updates.

Numeric filename prefixes set the order. If `02` is hidden, `03` becomes the second visible chapter. Keep published filenames stable because the folder and filename form the URL. You can change the title without changing the URL.

### Change the course image

1. Save a wide image in `public/`. A 2:1 image such as 1280 × 640 fits the card. Other shapes are cropped around the center.
2. In the overview's existing settings, add one line with the path starting at `/`. For example, [Agentic Memory](content/courses/agentic-memory/index.md) uses `cover: /agentic-memory/cover.webp` for [this file](public/agentic-memory/cover.webp). Leave `public` and `/mehdiwebsite` out of the path.
3. Check the homepage and Courses page, then commit the image and `index.md` together. Delete the `cover` line to get the default illustration back.

### Other settings and downloads

| Setting | When to use it |
| --- | --- |
| `title` | Required on every page. Quote titles that contain a colon. |
| `cover` | Optional image on the homepage and Courses page. Set it on the overview only. |
| `description` | Short summary for the course card. Use the overview body for the full introduction. |
| `label` | Text such as `Beginner / 3 hours`. It doesn't control chapter order. |
| `tags` | Search terms, for example `[Python, RAG]`. |
| `priority` | Optional whole number such as `30` on the overview to help feature the course on the homepage. |
| `date` | Optional sorting date. A future date won't schedule publication. |
| `lang` | Defaults to `en`. Use `fr` or `ar` when appropriate. |

For a download, save `public/optimization/lab.ipynb` and write `[Download the notebook](/optimization/lab.ipynb)` in the Markdown body. Leave `public` and `/mehdiwebsite` out of the link. [Agentic Memory's overview](content/courses/agentic-memory/index.md) shows how to link a notebook, workshop ZIP and interactive lab. Markdown code blocks display code without running it.

### Preview and publish

**Local preview.** From the repository root after [first-time setup](../README.md#preview-and-publish-from-powershell), run the following commands.

```powershell
Set-Location v2
npm.cmd run dev
```

Open the address Astro prints and select **Courses**. The usual address is [localhost:4321/courses/](http://localhost:4321/courses/). Check the chapter count and open a chapter. Saving locally doesn't change the public site. Stop the server with Ctrl+C.

**Publish from PowerShell.** Continue from `v2/`. Check that the branch is `main`. For the example above, stage just the Optimization folder. To publish only chapter 9, use its file path instead. Stage any linked downloads too. Review the staged files before committing.

```powershell
git status --short --branch
git add -- content/courses/optimization/
git diff --cached --stat
git diff --cached
git commit -m "Publish the Optimization course and first chapter"
git push origin main
```

**Publish from GitHub.** Commit to `main` or merge your branch into `main`. There is no separate push step in the browser.

Check the [latest deployment](https://github.com/mehdiz5/mehdiwebsite/actions/workflows/deploy.yml), then open [the live Courses page](https://mehdiz5.github.io/mehdiwebsite/courses/). To take a page offline, add the appropriate draft flag, remove links to any pages that will disappear, and publish again. If a build fails, the last successful version stays online.

## Knowledge

Use nested folders such as `content/knowledge/mathematics/geometry/angles.md`. Start with the [cosine similarity note](content/knowledge/mathematics/cosine-similarity.md). Use headings for definitions, examples and edge cases. A short `description` appears in the index. The sidebar groups notes by folder and filters by path, title or tags.

Run `npm.cmd run dev` and open [Knowledge](http://localhost:4321/knowledge/). On mobile, tap **Browse notes**. The Pages build excludes this collection from navigation, homepage, search and generated routes. Public articles must not link to local Knowledge URLs. A committed note is still visible in the GitHub repository.

**Python and Quarto** are available on the local `feature/quarto-local` branch. From `v2` on that branch, use `npm.cmd run lab` for trusted `.qmd` and `.ipynb` files under Writing and Knowledge. The public workflow uses Markdown. A fenced Python block in Markdown displays highlighted code without executing it.

## Publications

Add one file such as `content/research/example-paper.md`. Replace all example values, including the links, and remove the draft flag when ready.

```markdown
---
title: "Paper title"
authors: "First Author, Mehdi Zakaria Adjal, Last Author"
date: 2026-07-10
label: "Venue · 2026"
paper: https://example.org/paper
tags: [Retrieval, Vision]
priority: 0
draft: true
---

## Abstract

Write the abstract or a short summary.

[Read the paper](https://example.org/paper)
```

The `paper` field links the CV title. Include a Markdown link in the article body for visitors to the research page. Use the full publication date when known. If you only know the year, omit `date` and end `label` with the four-digit year. The Research list and CV sort newest first.

## Projects

Copy [RotNet](content/projects/rotnet.md) or create `content/projects/example.md`.

```markdown
---
title: Project name
label: Computer vision
repo: https://github.com/owner/project
cv: Built an image retrieval system and measured recall on held-out data.
draft: true
---

Explain the problem, your contribution and the result.

[Source code](https://github.com/owner/project)
```

Omit `cv` to keep the project off the CV. Use `repo` for the CV link. Include public links in the article too.

## Profile and CV

| Change | File and field |
| --- | --- |
| Professional role and doctoral title | [profile.md](profile.md) → `role` and `academicRole` |
| Italic sentence and profile links | [profile.md](profile.md) → `line`, `github`, `scholar`, `linkedin`, `orcid` |
| Biography, contact links and optional portrait | Body of [profile.md](profile.md). Update repeated contact links there too. Add `portrait: /portrait.jpg` above the closing YAML line and put the image under `public/`. |
| Current position and research focus | [cv.md](cv.md) → `position` and `focus` |
| New job or degree | Copy one item in `experience` or `education`, preserving indentation and quoting dates. Put the newest item first. |
| Skills | Markdown body of [cv.md](cv.md) |
| Papers and selected projects | Edit the source files in `content/research/` and `content/projects/`. |

Open [the local CV](http://localhost:4321/cv/) and select **Download PDF** after a substantial edit. Check page breaks and links. Each build generates `Mehdi-Zakaria-Adjal-CV.pdf` from the same page. Leave the generated PDF out of Git.

## Ordering and visibility

| Field | Effect |
| --- | --- |
| `draft: true` | Hides an entry locally and on Pages. Remove the line to see it. |
| `sample: true` | Shows a labeled example after real entries. Samples stay off the CV. |
| `priority: 30` | Higher numbers appear earlier in homepage selections. Default is 0. RAVE uses 20 and HHNet uses 10. |
| `date: 2026-12-13` | Breaks priority ties, newest first. Research and CV publication lists always use chronological order. |

The homepage shows up to two items per section. Use `priority` on the course overview for a featured curriculum. Dates do not schedule a release. To unpublish a page, mark it as a draft, update links to it, then commit and push. Anything pushed to GitHub may remain in repository history.

## Links, images and code

Use site paths with a leading and trailing slash for articles. The build adds the GitHub Pages project prefix. Put shared public media under `public/` and omit that folder from the link. For example, save a plot as `public/images/plot.png` and use the following Markdown.

````markdown
[Read the ECIR paper](/research/hhnet/)

![Recall rises with the number of retrieved images](/images/plot.png)

```python
from math import hypot
print(hypot(3, 4))
```
````

A language name enables syntax highlighting. Readers can copy the code or wrap long lines. Everything under `public/` is copied to the deployed site, even if the referring page is a draft. Store private assets elsewhere.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| A page is missing | Check the current branch, file extension, directory, YAML title and draft flags. Check the course overview too. Knowledge appears locally only. |
| A link fails on Pages | Match filename case, check trailing slashes and remove any manually added `/mehdiwebsite` prefix from Markdown links. |
| The CV is missing an entry | Check `sample`, `draft` and the project's `cv` field. Open the generated PDF again. |
| The build fails on YAML | Quote titles with colons, preserve indentation and use an ISO date. Read the first error naming your file. |
| The old site is still visible | Check [the latest deployment](https://github.com/mehdiz5/mehdiwebsite/actions/workflows/deploy.yml). Only pushes to `main` publish. A failed build leaves the previous site online. |

## Maintenance

Use the [setup and publishing instructions](../README.md) first. The following checks run from `v2/` with Node 24. Stop the development server before testing a static build.

```powershell
npm.cmd run build
npm.cmd test
```

To reproduce the Pages build locally in PowerShell, use the following commands. This check verifies project-prefixed links and excludes Knowledge.

```powershell
$env:PAGES_BUILD = 'true'
try {
    npm.cmd run build
    if ($LASTEXITCODE -eq 0) { node scripts/check-pages.mjs }
} finally {
    Remove-Item Env:PAGES_BUILD
}
```

The deployment workflow lives in [deploy.yml](../.github/workflows/deploy.yml). Content fields are defined in [content.config.ts](src/content.config.ts), section visibility and ordering in [library.ts](src/library.ts), and course grouping in [curricula.ts](src/curricula.ts). Astro routes live under `src/pages/` and shared UI under `src/components/`. Build output in `dist/` is disposable.

## Homepage motion

The local Git tag `mza-before-ink-experiment` preserves the previous version at `505c4d7`, including the theme fix. The original motion experiment is preserved at `2b29e04`.

The five-second opening uses a separate first-visit flag for this version. Replay it from the homepage. Move the pointer across the signature to paint with the nib, or tap the signature to reveal the gold ornament. The section marks stay until the whole section leaves the viewport. Reduced motion retains static dividers. The opening starts with an ink landscape and a geometric gold medallion. The brush ring forms around the handwritten signature.

The three ridge textures are generated offline with `node scripts/landscape.mjs`. The penwork is decorative and adds no text to the original name.

The original brush artwork is a provisional interpretation of مهدي. Pressure curves in `scripts/ink.mjs` are rendered offline with Chromium Canvas into three transparent WebP layers for the signature, a fourth for the opening circle and a fifth for the scroll accents. The header and footer use the original red seal from `public/favicon.svg`. Rebuild them only when changing the art with `node scripts/ink.mjs`. The SVG masks in `src/pages/index.astro` follow those curves. Newsreader, DM Sans, IBM Plex Mono, Source Serif 4, JetBrains Mono and Noto Naskh Arabic are self-hosted with their licenses in `public/licenses/`.

## Sources and archives

The former Hugo site and static output remain on the remote branches `old` and `old-pages`.

The update draws on the Hugo portfolio, [GitHub](https://github.com/mehdiz5), [the doctoral announcement](https://www.linkedin.com/feed/update/urn%3Ali%3Aactivity%3A7393382733118332928/) and [Faïcel Chamroukhi’s team directory](https://chamroukhi.com/team.php). The directory links the Scholar profile. The selected work is documented in the [BERT²S program](https://berts-workshop.github.io/accepted-papers/), [ECIR proceedings](https://ir.webis.de/anthology/publications/rec%2Bconf%2Becir%2BBerricheAB25) and [DEMO workshop listing](https://aiworkshoptracker.com/workshop/icml-2026-demo/).
