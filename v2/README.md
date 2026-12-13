# Mehdi Zakaria Adjal · Astro prototype

This directory is the complete local Milestone 1 site on `redesign/v2`. Production still uses Hugo. Pushing this branch does **not** publish Astro. Keep the two sites separate until launch is approved.

## Preview on this computer

In PowerShell, from the repository root on `redesign/v2`, run

```powershell
Set-Location v2
npm.cmd run dev -- --host 127.0.0.1 --port 4321
```

Open [the homepage](http://127.0.0.1:4321/). Save a Markdown file to see changes locally. Stop the server with Ctrl+C. On a fresh checkout, first install dependencies with `npm.cmd ci` inside `v2`, then run `npx.cmd playwright install chromium --only-shell` once for the PDF generator and tests. The tested Node version is 24.18.0.

The first homepage visit draws the name. Use **Replay intro** to see it again or **Skip intro** or Escape to leave early. Reduced motion disables the sequence. Deep links open directly. The theme follows the OS until you use the sun or moon. Ctrl+K or Cmd+K searches titles, sections, labels, descriptions and tags. Enter opens the first match.

## Homepage motion

The local Git tag `mza-before-ink-experiment` preserves the previous version at `505c4d7`, including the theme fix. The original motion experiment is preserved at `2b29e04`.

The five-second opening uses a separate first-visit flag for this version. Replay it from the homepage. Move the pointer across the signature to paint with the nib, or tap the signature to reveal the gold ornament. The section marks stay until the whole section leaves the viewport. Reduced motion retains static dividers. The opening starts with an ink landscape and a geometric gold medallion. The brush ring forms around the handwritten signature.

The three ridge textures are generated offline with `node scripts/landscape.mjs`. The penwork is decorative and adds no text to the original name.

## Write a page

Create a UTF-8 Markdown file such as `content/writing/ai/attention.md` under this directory. Use a short lowercase filename with hyphens. Only the title is required.

```markdown
---
title: "What does attention measure?"
date: 2026-12-13
tags: [Transformers, Attention]
draft: true
---

Write the opening paragraph here.

## An example

Continue with ordinary Markdown.
```

Remove `draft: true` to include the page in the local preview and static build. Drafts are excluded even in preview. Only add content to Git that you are willing to share with the repository’s readers. A draft flag does not make a file private.

| Location under v2 | Purpose |
| --- | --- |
| `profile.md` | Edit the homepage role, italic line and social links at the top. The body is the About page. An optional `portrait: /portrait.jpg` uses `public/portrait.jpg` on About. |
| `cv.md` | Edit the current position, focus, experience, education and technical skills here. |
| `content/research/` | One paper per file. See `hhnet.md` for a venue label, authors, abstract and link. |
| `content/projects/` | Project descriptions and links. |
| `content/writing/ai/`, `content/writing/sociology/` | Writing categories inferred from the directory. |
| `content/courses/<course>/` | Individual pages. Prefix chapter filenames with 01, 02 and so on. Full course navigation comes later. |
| `content/knowledge/<topic>/` | Nested notes. See `mathematics/cosine-similarity.md` and the Arabic draft `mathematics/vectors.md`. |

An entry gets a URL from its path, e.g. `/writing/ai/attention/`. Moving or renaming it may change the URL. Link to other pages using their site paths. Headings in the body start at `##`. Optional fields are `description`, `date`, `tags`, `label`, `category`, `lang` (en, fr or ar), `sample` and `draft`. Use `lang: ar` for a right-to-left article. The interface stays in English. A label overrides the inferred category or year.

The five section lists and search entries update from the files. Each homepage section shows up to two entries. Samples follow real entries. Set an optional nonnegative integer `priority` to feature work. Higher numbers appear first within each group. RAVE uses 20 and HHNet uses 10. The default is 0. Ties use the most recent date, then the path. The sociology essay, course and knowledge demonstration are marked as samples. The prototype includes selected Hugo material, with the original essay title typo corrected and the heading levels adjusted.

## Update the CV

Edit the Markdown files above. Each published research entry appears in [the CV](http://127.0.0.1:4321/cv/) with its `title`, `label`, `authors` and optional public `paper` URL. For a project to appear, add a one-sentence `cv` summary and an optional `repo` URL to its front matter. Drafts and samples stay off the CV. Use `priority` to set the order. The same files feed both the website and the PDF.

**Download PDF** prints a fresh copy in local development. The static build prints the same page with headless Chromium and stores it at `dist/Mehdi-Zakaria-Adjal-CV.pdf`. The current content fits two A4 pages. A longer publication list can add pages, so review the download after large changes. No exported PDF needs to be committed.

## Developer checks

From `v2`, use the lockfile. The preview server and tests run on loopback.

```powershell
npm.cmd ci
npx.cmd playwright install chromium --only-shell
npm.cmd run build
npm.cmd test
npm.cmd run preview -- --host 127.0.0.1
```

The tests use their own preview on port 4337. Screenshots are in ignored `test-results/`. The build goes to `v2/dist/`. No Hugo or Quarto install is required.

The original brush artwork is a provisional interpretation of مهدي. Pressure curves in `scripts/ink.mjs` are rendered offline with Chromium Canvas into three transparent WebP layers for the signature, a fourth for the opening circle and a fifth for the scroll accents. The header and footer use the original red seal from `public/favicon.svg`. Rebuild them only when changing the art with `node scripts/ink.mjs`. The SVG masks in `src/pages/index.astro` follow those curves. Newsreader, DM Sans, IBM Plex Mono and Noto Naskh Arabic are self-hosted with their licenses in `public/licenses/`.

## Review record

The static build produced 22 pages and a two-page CV. Fifteen Playwright tests passed in headless Chromium on Windows. They cover light and dark desktop and mobile views, OS theme, repeated theme switches, browser color-scheme overrides and toggle persistence, intro, replay, keyboard skip, reduced motion, direct links, search, menu, tablet touch emulation, no-JavaScript reading the profile links, a CV download and 320px overflow on the generated routes. Homepage axe checks used WCAG 2.0 and 2.1 A/AA tags. The Arabic draft was absent from generated HTML. This does not establish full WCAG conformance or real-device and cross-browser coverage.

The original signature and seal are retained. Review the opening sequence, scroll timing, homepage line and sample material. The Hugo experience page gives two different PhD start dates. The CV uses year-only dates where records differ. Paris Cité is listed as master's studies pending confirmation of the award. Contact goes through LinkedIn.

The update draws on the Hugo portfolio, [GitHub](https://github.com/mehdiz5), [the doctoral announcement](https://www.linkedin.com/feed/update/urn%3Ali%3Aactivity%3A7393382733118332928/) and [Faïcel Chamroukhi’s team directory](https://chamroukhi.com/team.php). The directory links the Scholar profile. The selected work is documented in the [BERT²S program](https://berts-workshop.github.io/accepted-papers/), [ECIR proceedings](https://ir.webis.de/anthology/publications/rec%2Bconf%2Becir%2BBerricheAB25) and [DEMO workshop listing](https://aiworkshoptracker.com/workshop/icml-2026-demo/).

## Migration boundary

- This prototype supports Markdown. Planned work includes MDX, Quarto, notebooks, math and references, course navigation, backlinks, graph, full-text search, redirects and approved automatic publishing. No new deployment workflow is active.
- The Hugo configuration points to `mehdiadjal.com`. The local `origin/gh-pages` snapshot has `mehdiadjal.site` in CNAME. Verify the intended domain and live Pages settings before launch. No domain changes were made.
- Preserve `/projects/`. Map `/experience/` to About, `/papers/` to Research, and `/papers/{hhnet,beamwalk,meta}/` to the matching research slugs. Review `/papers/research/` separately for the manuscripts. Map `/blog/` to Writing and retain both `/blog/guide-pytorch/` and `/blog/how-to-structure-dl-research-project/` as aliases for the essay. Audit the old blog placeholder, pagination, feeds, tags and categories at migration.
- The Hugo workflow on main publishes to gh-pages. The PaperMod submodule was uninitialized locally. The prototype does not depend on it. Do not publish the prototype build or remove its noindex directive before approval.
