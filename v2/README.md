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
│   ├── courses/representation-learning/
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

Each folder under `content/courses/` gives one curriculum card. To start a course called Optimization, create `content/courses/optimization/index.md` and copy this example.

```markdown
---
title: Optimization
label: Intermediate
description: Implement gradient descent and diagnose unstable updates.
draft: true
---

You’ll need basic derivatives and Python. By the end you’ll be able to choose a learning rate for a quadratic loss.
```

Add `01-gradients.md`, `02-learning-rate.md` and more chapters alongside it. Each chapter is an article.

```markdown
---
title: What does the gradient tell us?
---

Start with a concrete example.

## Derivation

Explain one step at a time.

## Exercise

Ask the reader to predict the next update.
```

- The overview supplies the card title, level and description. Its body introduces the course. The generated curriculum links directly to each chapter.
- Numeric filename prefixes set chapter order. Chapter numbers, counts, previous and next links and the chapter menu update automatically. Preserve filenames after publishing to keep existing URLs working.
- Keep `draft: true` on the overview to hide the entire course. Remove it to preview or publish. Draft an individual chapter to hide only that chapter.
- See [Representation learning](content/courses/representation-learning/). Remove `sample: true` from any file you copy for a real course.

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
