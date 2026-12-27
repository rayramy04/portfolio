const fs = require('fs');
const path = require('path');

// ==========================================
// LOAD SEO CONFIGURATION
// ==========================================
// All SEO settings are now centralized in data/seo-config.js
const seoConfig = require('./data/seo-config.js');

const pages = ['index', 'summary', 'about', 'cv', 'projects', 'links', 'privacy'];

// ==========================================
// SCRIPT CONFIGURATIONS
// ==========================================
// Define required scripts for each page
const pageScripts = {
    index: `    <!-- Scripts -->
    <script async id="particles-library" src="https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js"></script>
    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="data/home.js"></script>
    <script src="js/pages-unified.js"></script>`,
    about: `    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="data/about.js"></script>
    <script src="js/pages-unified.js"></script>`,
    summary: `    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="data/summary.js"></script>
    <script src="js/pages-unified.js"></script>`,
    cv: `    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="data/cv.js"></script>
    <script src="js/pages-unified.js"></script>`,
    projects: `    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="data/projects.js"></script>
    <script src="js/pages-unified.js"></script>`,
    privacy: `    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="js/pages-unified.js"></script>`,
    links: `    <script src="js/utils/dom-helpers.js"></script>
    <script src="js/utils/html-generator.js"></script>
    <script src="js/utils/data-populator.js"></script>
    <script src="data/common.js"></script>
    <script src="data/links.js"></script>
    <script src="js/pages-unified.js"></script>`
};

// ==========================================
// GENERATE OG/TWITTER TAGS
// ==========================================
function generateMetaTags(pageName, pageConfig, lang) {
    const pageUrl = pageUrlFor(pageName, lang);
    const alternates = languages.length < 2 ? '' : [...languages, 'x-default'].map(code =>
        `    <link rel="alternate" hreflang="${code}" href="${pageUrlFor(pageName, code === 'x-default' ? rootLang : code)}">\n`).join('');
    const ogImageUrl = `${seoConfig.baseUrl}${pageConfig.ogImage}`;

    return `    <link rel="canonical" href="${pageUrl}">
${alternates}    <!-- Open Graph / Facebook -->
    <meta property="og:type" content="website">
    <meta property="og:locale" content="${LOCALES[lang]}">
    <meta property="og:url" content="${pageUrl}">
    <meta property="og:title" content="${pageConfig.title}">
    <meta property="og:description" content="${pageConfig.metaDescription}">
    <meta property="og:image" content="${ogImageUrl}">

    <!-- Twitter -->
    <meta property="twitter:card" content="summary">
    <meta property="twitter:url" content="${pageUrl}">
    <meta property="twitter:title" content="${pageConfig.title}">
    <meta property="twitter:description" content="${pageConfig.metaDescription}">
    <meta property="twitter:image" content="${ogImageUrl}">

`;
}

// The data files expose their settings on window in the browser.
function loadBrowserData(file, globals = {}) {
    const previousWindow = global.window;
    global.window = { ...globals };
    try {
        const dataPath = require.resolve(file);
        delete require.cache[dataPath];
        require(dataPath);
        return global.window;
    } finally {
        if (previousWindow === undefined) {
            delete global.window;
        } else {
            global.window = previousWindow;
        }
    }
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

const { commonData } = loadBrowserData('./data/common.js');
const { navigation } = commonData;

// ==========================================
// LANGUAGES
// ==========================================
// data/common.js decides which languages exist. `current` is served from the
// site root and every other available language from its own directory (ja/ or en/).
const LOCALES = { en: 'en_US', ja: 'ja_JP' };
const languages = commonData.lang?.available ?? Object.keys(LOCALES);
const rootLang = commonData.lang?.current ?? 'en';
if (!Array.isArray(languages) || languages.length === 0 || new Set(languages).size !== languages.length
    || languages.some(lang => !Object.hasOwn(LOCALES, lang))) {
    throw new Error(`Unsupported lang.available in data/common.js: ${JSON.stringify(languages)}. Use ['en'], ['ja'] or ['en', 'ja']`);
}
if (!languages.includes(rootLang)) {
    throw new Error(`lang.current in data/common.js is "${rootLang}", which is not listed in lang.available`);
}
const prefixFor = lang => (lang === rootLang ? '' : lang + '/');
const pageUrlFor = (pageName, lang) =>
    seoConfig.baseUrl + prefixFor(lang) + (pageName === 'index' ? '' : pageName + '.html');

// Marks the pages written to ja/ or en/, so that a page you made yourself under
// the same name is never overwritten here or committed by sync-template.sh,
// which looks for the same text: change it in both files.
const GENERATED_MARK = '<!-- Generated by generate-pages.js: changes here are overwritten -->';
const isGenerated = file => fs.readFileSync(path.join(__dirname, file), 'utf8').includes(GENERATED_MARK);
const languagePages = lang => pages.map(page => `${lang}/${page}.html`).filter(file => fs.existsSync(path.join(__dirname, file)));

function writePage(file, html) {
    const marked = file.includes('/') ? `${html.trimEnd()}\n${GENERATED_MARK}\n` : html;
    fs.writeFileSync(path.join(__dirname, file), marked);
}

// Plain links, so crawlers and visitors without JavaScript can change language.
function renderLanguageSwitch(pageName, lang) {
    if (languages.length < 2) return '';
    return languages.map(code => {
        const { flag = '', label = code.toUpperCase() } = commonData.ui?.langSwitch?.[code] ?? {};
        const href = prefixFor(code) + (pageName === 'index' ? '' : pageName + '.html') || './';
        const current = code === lang;
        return `
                <a href="${href}" class="lang-btn${current ? ' active' : ''}" data-lang="${code}" hreflang="${code}"${current ? ' aria-current="true"' : ''}>
                    <span class="flag" aria-hidden="true">${escapeHtml(flag)}</span>
                    <span class="label">${escapeHtml(label)}</span>
                </a>`;
    }).join('') + '\n            ';
}
const linksEntry = navigation.find(item => (item.id ?? item.name.toLowerCase()) === 'links');
const linksURL = new URL(linksEntry?.href ?? 'links.html', seoConfig.baseUrl);
// Query strings and fragments must not redirect the built-in page to itself.
const builtIn = new URL('links.html', seoConfig.baseUrl);
const externalLinks = linksURL.origin !== builtIn.origin || linksURL.pathname !== builtIn.pathname;
const menu = navigation.map(({ name, href }) => {
    const url = new URL(href, 'https://portfolio.invalid/');
    if (!href.trim() || /[\s"<>\\]/.test(href) || href.startsWith('//') || url.protocol !== 'https:' || url.username || url.password) {
        throw new Error(`Invalid navigation href for ${name}: use a relative path or HTTPS URL`);
    }
    return `<a href="${escapeHtml(href)}" class="nav-link hover-lift">${escapeHtml(name)}</a>`;
}).join('\n                ');

// ==========================================
// PROJECT FILTER BUTTONS
// ==========================================
// Keeps the static filter buttons in projects.html in sync with
// window.projectCategories (data/projects.js), so crawlers and
// no-JS visitors see the same categories as everyone else.
function renderProjectFilters(content) {
    const categories = loadBrowserData('./data/projects.js', { commonData }).projectCategories;
    if (!Array.isArray(categories)) {
        console.warn('⚠ window.projectCategories not found in data/projects.js; filter buttons left unchanged');
        return content;
    }

    // "All" button, followed by zero or more category buttons (LF or CRLF)
    const filterButtons = /^([ \t]*)(<button class="filter-btn active" data-category="all">All<\/button>)(\r?\n)(?:[ \t]*<button class="filter-btn" data-category="[^"]*">[^<]*<\/button>\r?\n)*/m;
    const match = content.match(filterButtons);
    if (!match) {
        console.warn('⚠ Filter buttons not found in content/projects-content.html; left unchanged');
        return content;
    }

    const [, indent, allButton, newline] = match;
    const buttons = categories
        .map(name => `${indent}<button class="filter-btn" data-category="${escapeHtml(name)}">${escapeHtml(name)}</button>${newline}`)
        .join('');
    return content.replace(filterButtons, () => `${indent}${allButton}${newline}${buttons}`);
}

// ==========================================
// GENERATE PAGE
// ==========================================
function generatePage(pageName, lang) {
    const prefix = prefixFor(lang);
    const defaults = seoConfig.pages[pageName];
    if (!defaults) {
        console.error(`No SEO config found for page: ${pageName}`);
        return;
    }

    const pageConfig = { ...defaults, ...defaults[lang] };

    // Static Pages cannot issue a server-side redirect for a single HTML file.
    if (pageName === 'links' && externalLinks) {
        const target = escapeHtml(linksURL.href);
        const redirect = `<!DOCTYPE html>
<html lang="${lang}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Links</title>
    <link rel="canonical" href="${target}">
    <meta http-equiv="refresh" content="0; url=${target}">
</head>
<body><a href="${target}">Links</a></body>
</html>
`;
        writePage(`${prefix}links.html`, redirect);
        console.log(`✓ Generated ${prefix}links.html (redirect)`);
        return;
    }

    // Read template and content
    const templatePath = path.join(__dirname, 'template-base.html');
    const contentPath = path.join(__dirname, 'content', `${pageName}-content.html`);

    let template = fs.readFileSync(templatePath, 'utf8');
    let content = fs.readFileSync(contentPath, 'utf8');

    const text = value => escapeHtml(value?.[lang] ?? value?.en ?? value);
    if (pageName === 'privacy') {
        content = content.replace(/[ \t]*<!-- (en|ja) -->([\s\S]*?)<!-- end -->/g,
            (_, code, body) => code === lang ? "            " + body : '')
            .replaceAll('{{EMAIL}}', escapeHtml(commonData.profile.email));
    }
    if (pageName === 'index') {
        const { hero } = loadBrowserData('./data/home.js', { commonData }).homeData;
        const buttons = ['summary', 'projects'].map(key =>
            '<a class="btn btn-primary hover-lift" href="' + key + '.html">' + text(hero.cta[key]) + '</a>');
        content = content
            .replace('id="hero-name">', () => 'id="hero-name">' + text(hero.name))
            .replace('id="hero-title">', () => 'id="hero-title">' + text(hero.subtitle))
            .replace('id="keywords-list">', () => 'id="keywords-list">' +
                hero.keywords.map(item => '<li class="keyword-item">' + text(item) + '</li>').join(''))
            .replace('id="hero-cta">', () => 'id="hero-cta">' + buttons.join(' '));
    }

    if (pageName === 'projects') {
        content = renderProjectFilters(content);
    }

    // Keep both home-page destinations useful when scripting is disabled.
    if (pageName === 'summary' || pageName === 'projects') {
        let fallback;
        if (pageName === 'summary') {
            const { summaryData: data } = loadBrowserData('./data/summary.js', { commonData });
            const achievements = data.topAchievements.map(item =>
                `<li>${text(item.date)} — ${text(item)}</li>`).join('');
            fallback = `<h1>${text(data.intro.name)}</h1><p>${text(data.aboutMe)}</p><ul>${achievements}</ul>`;
        } else {
            const { projectsData } = loadBrowserData('./data/projects.js', { commonData });
            fallback = '<h1>Projects</h1>' + (projectsData || []).map(project => {
                const links = [[project.githubUrl, 'GitHub'], [project.liveUrl, 'Live Demo']]
                    .filter(([url]) => url && /^(https:\/\/|[\w-]+\.html$)/.test(url))
                    .map(([url, label]) => `<a href="${escapeHtml(url)}">${label}</a>`).join(' · ');
                return `<h2>${text(project.name)}</h2><p>${text(project.description)}</p>${links}`;
            }).join('\n');
        }
        content = content.replace(/<main[^>]*>/, tag =>
            tag + '<noscript>' + fallback + '</noscript>');
    }

    // Generate meta tags
    const metaTags = generateMetaTags(pageName, pageConfig, lang);

    // Replace placeholders (use replaceAll to handle multiple occurrences)
    template = template.replaceAll('{{TITLE}}', pageConfig.title);
    template = template.replaceAll('{{META_DESCRIPTION}}', pageConfig.metaDescription);
    template = template.replaceAll('{{META_KEYWORDS}}', pageConfig.metaKeywords);
    template = template.replaceAll('{{AUTHOR}}', seoConfig.author);
    template = template.replaceAll('{{SITE_NAME}}', seoConfig.siteName);
    template = template.replaceAll('{{ADDITIONAL_HEAD}}', metaTags);
    template = template.replaceAll('{{MAIN_CONTENT}}', content);
    template = template.replaceAll('{{SCRIPTS}}', pageScripts[pageName]);

    const support = seoConfig.supportLink;
    template = template.replace('{{SUPPORT_LINK}}', () => support?.url
        ? ` ・ <a href="${support.url}" target="_blank" rel="noopener noreferrer" style="color:inherit">${support.label}</a>`
        : '');

    template = template.replace('{{NAVIGATION}}', () => menu);

    // Keep a regional code such as en-US when it already matches the page language.
    template = template.replace(/(<html\b[^>]*\blang=")([^"]*)/, (match, start, code) =>
        (code.split('-')[0] === lang ? match : start + lang));

    if (prefix) {
        // Resolve shared scripts, images and downloads from the portfolio root.
        // Only generated pages exist in the language directory; other links stay as written.
        const generated = new RegExp(`(\\shref=")((?:${pages.join('|')})\\.html)(?=["?#])`, 'g');
        template = template.replace('<head>', '<head>\n    <base href="../">')
            .replace(generated, (match, start, file) => start + prefix + file);
    }

    template = template.replace(/(<div class="lang-switch" id="lang-switch">)\s*(?=<\/div>)/,
        (match, start) => start + renderLanguageSwitch(pageName, lang));

    // Write generated page
    writePage(`${prefix}${pageName}.html`, template);

    console.log(`✓ Generated ${prefix}${pageName}.html`);
}

// ==========================================
// GENERATE SITEMAP
// ==========================================
function generateSitemap() {
    const pages = [
        { name: 'index', priority: '1.0', changefreq: 'monthly' },
        { name: 'summary', priority: '0.85', changefreq: 'monthly' },
        { name: 'about', priority: '0.8', changefreq: 'monthly' },
        { name: 'cv', priority: '0.9', changefreq: 'monthly' },
        { name: 'projects', priority: '0.9', changefreq: 'weekly' },
        { name: 'privacy', priority: '0.3', changefreq: 'yearly' },
        { name: 'links', priority: '0.7', changefreq: 'monthly' }
    ];

    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

    pages.forEach(page => {
        if (page.name === 'links' && externalLinks) return;
        for (const lang of languages) {
            sitemap += `    <url>
        <loc>${pageUrlFor(page.name, lang)}</loc>
        <changefreq>${page.changefreq}</changefreq>
        <priority>${page.priority}</priority>
    </url>
`;
        }
    });

    sitemap += `</urlset>
`;

    const sitemapPath = path.join(__dirname, 'sitemap.xml');
    fs.writeFileSync(sitemapPath, sitemap);

    console.log('✓ Generated sitemap.xml');
}

// ==========================================
// MAIN
// ==========================================
// Generate all pages
const ownPages = languages.filter(prefixFor).flatMap(languagePages).filter(file => !isGenerated(file));
if (ownPages.length) {
    throw new Error(`Not written by generate-pages.js: ${ownPages.join(' ')}. Move or rename them, then run it again`);
}
for (const lang of languages) {
    const dir = path.join(__dirname, prefixFor(lang));
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir);
        console.warn(`⚠ Created ${lang}/. Commit it with the other generated pages: git add ${lang}`);
    }
    pages.forEach(pageName => generatePage(pageName, lang));
}

// Pages of a language that is no longer served stay on disk until you delete them.
for (const lang of Object.keys(LOCALES)) {
    if (languages.includes(lang) && prefixFor(lang)) continue;
    const stale = languagePages(lang).filter(isGenerated);
    if (stale.length) console.warn(`⚠ No longer generated, safe to delete: ${stale.join(' ')}`);
}

// Generate sitemap
generateSitemap();

// Package only public files into a fresh directory for GitHub Pages.
if (process.argv.includes('--pages')) {
    const out = path.join(__dirname, '_site');
    fs.mkdirSync(out);
    const publisher = process.env.GITHUB_REPOSITORY === 'rayramy04/portfolio'
        && new URL(seoConfig.baseUrl).origin === 'https://rayrepo.com'
        ? 'pub-5258473959686495' : null;
    if (publisher) {
        fs.writeFileSync(path.join(out, 'ads.txt'), `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`);
    }
    const analytics = seoConfig.analytics;
    const track = analytics?.repository && analytics.repository === process.env.GITHUB_REPOSITORY
        && analytics.origin === new URL(seoConfig.baseUrl).origin && analytics.token;
    const files = languages.flatMap(lang => pages.map(page => `${prefixFor(lang)}${page}.html`));
    for (const file of files) {
        fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
        let html = fs.readFileSync(path.join(__dirname, file), 'utf8');
        // Verify ownership only on Ray's production homepage. No ad script.
        if (file === 'index.html' && publisher) {
            html = html.replace('</head>', `    <meta name="google-adsense-account" content="ca-${publisher}">\n</head>`);
        }
        if (track && !(file.endsWith('links.html') && externalLinks)) {
            const config = escapeHtml(JSON.stringify({ token: analytics.token }));
            const beacon = `    <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${config}"></script>`;
            html = html.replace('</body>', () => beacon + '\n</body>');
        }
        fs.writeFileSync(path.join(out, file), html);
    }
    for (const entry of ['assets', 'css', 'js', 'data', 'resume', 'robots.txt', 'sitemap.xml']) {
        fs.cpSync(path.join(__dirname, entry), path.join(out, entry), {
            recursive: true,
            filter: src => !path.basename(src).startsWith('.') && !fs.lstatSync(src).isSymbolicLink(),
        });
    }
}

console.log('\n✓ All pages generated successfully!');
