# Portfolio Website Template

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)

**[🇯🇵 日本語版 / Japanese](README.ja.md)**

---

A clean, responsive, and **bilingual** portfolio template built with vanilla HTML, CSS, and JavaScript. Free to fork, customize, and deploy.

**[🌟 Live Demo](https://rayrepo.com/)**

## Features

- **Bilingual** - Full English/Japanese support, with a separate URL for each language
- **Data-driven** - Edit content via JSON-like JavaScript files
- **Responsive** - Mobile-first design, works on all devices
- **Zero Dependencies** - Pure HTML/CSS/JS, no build step required
- **SEO Optimized** - Meta tags, sitemap, structured data
- **Customizable** - Easy color themes and content updates
- **Fork-friendly** - Merge strategy protects your customizations

## Quick Start

**Before publishing a fork or clone**, check the footer. The default Buy Me a Coffee link sends tips to Ray, and the Privacy Policy describes rayrepo.com.

- **Buy Me a Coffee** — In [data/seo-config.js](data/seo-config.js), replace `supportLink.url` with your own URL and adjust `supportLink.label`. Delete the entire `supportLink` property to hide the link.
- **Privacy Policy** — Set `profile.email` in [data/common.js](data/common.js) to a public contact address. Keep `{{EMAIL}}` in [content/privacy-content.html](content/privacy-content.html) and edit both the English and Japanese text to reflect your hosting, analytics, external resources and handling of inquiries. Changing `analytics` does not update the text. Remove the Cloudflare Web Analytics statement if you don’t use it.

Run `node generate-pages.js` and check both footers and the contact links in `privacy.html` and `ja/privacy.html`. Check again after upstream syncs, since `sync-template.sh` does not protect edits to the policy text.

```bash
# 1. Fork this repository on GitHub

# 2. Clone your fork
git clone https://github.com/YOUR-USERNAME/portfolio.git
cd portfolio

# 3. Edit your content
vim data/seo-config.js    # Your name, URLs, meta tags
vim data/common.js        # Social links, navigation
vim data/home.js          # Home page (hero, buttons)
vim data/links.js         # Links page
vim data/about.js         # Your story and values
vim data/summary.js       # Quick overview/summary
vim data/cv.js            # Experience and skills
vim data/projects.js      # Your projects
vim content/privacy-content.html

# 4. Regenerate HTML pages
node generate-pages.js

# 5. Test locally
python -m http.server 8000
# Open http://localhost:8000

# 6. Run the tests, then push (GitHub Actions checks and deploys to GitHub Pages)
node --test tests/*.test.js && bash tests/sync-template.test.sh
git add . && git commit -m "Update portfolio content" && git push
```

## Customization

### Essential Files to Edit

| File | Purpose |
|------|---------|
| `data/seo-config.js` | Name, URLs, meta descriptions |
| `data/common.js` | Language, navigation, social links, contact email (profile.email) |
| `data/about.js` | Personal story and values |
| `data/summary.js` | Quick overview/summary page content |
| `data/cv.js` | Work experience, skills, achievements |
| `data/projects.js` | Your projects |
| `css/palette.css` | Brand colors |
| `assets/**` | Replace with your images |
| `resume/**` | Add `resume-en.pdf` and `resume-ja.pdf` (optional) |

### Updating public resumes

Replace the relevant PDF in `portfolio` at `resume/resume-ja.pdf` (Japanese) or `resume/resume-en.pdf` (English). Check that the contents are safe to publish, then deploy the portfolio. `linkcard` links directly to the [Japanese PDF](https://rayrepo.com/resume/resume-ja.pdf) and [English PDF](https://rayrepo.com/resume/resume-en.pdf). No LinkCard copy or redeploy is needed.

### Bilingual Content Format

All data files support bilingual objects:

```javascript
{
    title: {
        en: "Software Engineer",
        ja: "ソフトウェアエンジニア"
    },
    description: {  // optional, depending on the section
        en: "Built scalable web applications",
        ja: "スケーラブルなWebアプリケーションを構築"
    }
}
```

### Change Colors

Edit `css/palette.css`:

```css
:root {
  --color-primary: #059669;        /* Your brand color */
  --color-primary-light: #34d399;
  --color-primary-dark: #047857;
}
```

### Change shared links

In `data/common.js`, change the `href` of the navigation item with `id: 'links'`. You can rename its label. Use `links.html` for the built-in page or an external HTTPS URL for a separate site. Run `node generate-pages.js` to update the menu and Summary. The LinkCard demo has its own liveUrl in `data/projects.js`. External mode turns `links.html` into a redirect and omits it from the sitemap. Switching back restores both. Older forks without IDs can keep the original English labels.

Cloudflare Web Analytics is added only to the Pages build when the repository and site origin match `data/seo-config.js`. Remove the analytics block or supply your own settings when forking. Everything in assets, css, js, data and resume is public.

Set `profile.email` once for Home, Summary, Links and Privacy Policy. The CV checks the PDF paths on its download buttons in `content/cv-content.html`.

### Languages and URLs

Edit `data/common.js`, then run `node generate-pages.js`:

```javascript
lang: {
    current: 'en',  // Served from the site root: 'en' or 'ja'
    available: ['en', 'ja']
}
```

| Setting | Pages |
|---------|-------|
| `current: 'en'`, `available: ['en', 'ja']` | English at `/`, Japanese at `/ja/` |
| `current: 'ja'`, `available: ['en', 'ja']` | Japanese at `/`, English at `/en/` |
| `current: 'en'`, `available: ['en']` | English at `/` only |
| `current: 'ja'`, `available: ['ja']` | Japanese at `/` only |

With one language there is no switcher, `hreflang` or second directory. Other languages, or a `current` that is not in `available`, stop the generator with an error. After you remove a language, the generator lists its old pages but leaves deleting them to you.

Pages written to `ja/` or `en/` end with a `Generated by generate-pages.js` comment. A page of your own with the same name (for example `ja/about.html`) is never overwritten: the generator stops and asks you to move or rename it.

Give a page its own Japanese title and description in `data/seo-config.js`. Anything you leave out uses the shared value:

```javascript
about: {
    title: 'About - Your Name',
    metaDescription: '...',
    ja: { title: '自己紹介 - あなたの名前', metaDescription: '...' },
}
```

### Share a Link in a Specific Language

Share the URL of that language, for example `https://your-site.com/ja/summary.html`. The site does not remember or guess a visitor's language, so every URL always shows the same one.

Older `?lang=en` and `?lang=ja` links still work: they open the matching page. Values not in `available` are ignored.

### Data Format Notes

- **`period` (education / experience)**: write `YYYY.MM - YYYY.MM` or `YYYY.MM - Present` (a hyphen with spaces on both sides). Experience is sorted automatically: ongoing roles first, then by end date (newest first), with the start date breaking ties. Education is sorted by start date. Awards, certifications and grants are sorted by `date`.
- **Project categories**: the filter buttons come from `window.projectCategories` in `data/projects.js`. Give each project at most 3 `categories` (ideally one or two), spelled exactly as in that list. Pick the category that best describes what the project *is*, not every technology it uses.
- **After editing data or templates**, run `node generate-pages.js`. It rebuilds the HTML pages and `sitemap.xml`, and it rewrites the static filter buttons in `projects.html` from `window.projectCategories`.

## Fork & Update Workflow

This template is designed to be **forked and kept in sync** with upstream updates.

### How It Works

`./sync-template.sh` merges the upstream template into your fork and then puts your content back exactly as it was:

- You get new template features and bug fixes
- **Your content and colors stay exactly as they are** (see the list below)
- Pages are regenerated from the merged template and your data

**Kept as yours** (listed with `merge=ours` in `.gitattributes`):
- `data/**` - Your content (name, projects, experience)
- `css/palette.css` - Your brand colors
- `assets/**`, `resume/**` - Your images and PDFs
- `robots.txt`, `sitemap.xml`, `index.html`, `about.html`, `summary.html`, `cv.html`, `projects.html`, `links.html`, `ja/**`, `en/**` - Search-engine settings and generated pages (the script rebuilds them)

**Merged from upstream:** everything else, for example `generate-pages.js`, `template-base.html`, `content/*.html`, `js/**` and `css/style.css`. Upstream's changes to these files come in. If you also edited one of them, git merges both sides and the script stops on a conflict for you to resolve.

> **Why a script?** `merge=ours` on its own only decides *conflicts*, that is, files changed on both sides since the last common commit. A protected file that only upstream changed would be overwritten. The script merges with `--no-commit`, restores every `merge=ours` path from your side (and removes protected files that upstream added), regenerates the pages and commits. If a file that is not protected conflicts, it stops and lists it.

The script reads the `merge=ours` lines of your `.gitattributes`, so you can add your own (for example your own README or CI file).

### One-Time Setup

After forking, configure the merge strategy:

```bash
git config --local merge.ours.driver true

# Optional: Auto-regenerate HTML after a plain `git merge`
cp .github/hooks/post-merge .git/hooks/post-merge
chmod +x .git/hooks/post-merge
```

### Syncing Template Updates

```bash
./sync-template.sh
git push
```

**First sync from a version without `ja/`:** your older script leaves the new `ja/` pages uncommitted. Run `git add ja && git commit -m "Add Japanese pages"` before `git push`. Later syncs include them.

The script adds the `template-upstream` remote, fetches, asks for confirmation, merges, restores your protected files, runs `node generate-pages.js` and commits.

Avoid a plain `git merge template-upstream/main` unless you check afterwards that none of the files marked `merge=ours` in `.gitattributes` changed (for example `git diff ORIG_HEAD HEAD --stat -- data assets resume css/palette.css robots.txt`).

**For detailed setup instructions**: See [TEMPLATE_SETUP.md](TEMPLATE_SETUP.md)

## Project Structure

```
portfolio/
├── data/              # ← Edit these for your content
│   ├── seo-config.js
│   ├── common.js
│   ├── home.js
│   ├── links.js
│   ├── about.js
│   ├── summary.js
│   ├── cv.js
│   └── projects.js
├── assets/            # ← Your images
├── css/
│   ├── palette.css    # ← Your colors
│   └── style.css      # Template styles
├── resume/            # ← resume-en.pdf, resume-ja.pdf
├── content/           # Page fragments (template)
├── js/                # Page scripts (template)
├── template-base.html # Page layout (template)
├── generate-pages.js  # ← Run to regenerate HTML and sitemap.xml
├── sync-template.sh   # Pull template updates into a fork
├── tests/             # node --test tests/*.test.js ; bash tests/sync-template.test.sh
├── ja/                # Generated Japanese pages (en/ when Japanese is the root)
└── *.html             # Generated pages
```

## Deployment

### GitHub Pages

1. Go to Settings → Pages and set **Source** to **GitHub Actions**
2. Update `baseUrl` in `data/seo-config.js` with your GitHub Pages URL
3. Push to `main`. `.github/workflows/deploy.yml` checks the JavaScript, JSON and HTML, runs the tests, regenerates the pages and deploys

Works on any static hosting (Netlify, Vercel, Cloudflare Pages, etc.). If your host serves the repository without a build step, commit the generated pages, including `ja/`.

## SEO Settings

Control search engine visibility with `robots.txt` (copy `robots.txt.public` or `robots.txt.private` over it):

**Public** (default):
```txt
User-agent: *
Allow: /
```

**Private** (direct link only):
```txt
User-agent: *
Disallow: /
```

## Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/NewFeature`)
3. Test with both English and Japanese content, and run `node --test tests/*.test.js` and `bash tests/sync-template.test.sh`
4. Submit a pull request

## License

MIT License - Free for personal and commercial use. See [LICENSE](LICENSE) for details.

## Credits

- [Font Awesome](https://fontawesome.com/) - Icons
- [Google Fonts](https://fonts.google.com/) - Typography
- [Particles.js](https://vincentgarreau.com/particles.js/) - Background animations

---

**Requires**: Node.js 18+ (the tests use `node:test`)
