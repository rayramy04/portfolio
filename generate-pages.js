const fs = require('fs');
const path = require('path');

// ==========================================
// LOAD SEO CONFIGURATION
// ==========================================
// All SEO settings are now centralized in data/seo-config.js
const seoConfig = require('./data/seo-config.js');

// ==========================================
// SCRIPT CONFIGURATIONS
// ==========================================
// Define required scripts for each page
const pageScripts = {
    index: `    <!-- Scripts -->
    <script src="https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js"></script>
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
function generateMetaTags(pageName, pageConfig) {
    const pageUrl = pageName === 'index'
        ? seoConfig.baseUrl
        : `${seoConfig.baseUrl}${pageName}.html`;
    const ogImageUrl = `${seoConfig.baseUrl}${pageConfig.ogImage}`;

    return `    <link rel="canonical" href="${pageUrl}">
    <!-- Open Graph / Facebook -->
    <meta property="og:type" content="website">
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
function generatePage(pageName) {
    const pageConfig = seoConfig.pages[pageName];
    if (!pageConfig) {
        console.error(`No SEO config found for page: ${pageName}`);
        return;
    }

    // Static Pages cannot issue a server-side redirect for a single HTML file.
    if (pageName === 'links' && externalLinks) {
        const target = escapeHtml(linksURL.href);
        const redirect = `<!DOCTYPE html>
<html lang="en">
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
        fs.writeFileSync(path.join(__dirname, 'links.html'), redirect);
        return;
    }

    // Read template and content
    const templatePath = path.join(__dirname, 'template-base.html');
    const contentPath = path.join(__dirname, 'content', `${pageName}-content.html`);

    let template = fs.readFileSync(templatePath, 'utf8');
    let content = fs.readFileSync(contentPath, 'utf8');

    if (pageName === 'projects') {
        content = renderProjectFilters(content);
    }

    // Generate meta tags
    const metaTags = generateMetaTags(pageName, pageConfig);

    // Replace placeholders (use replaceAll to handle multiple occurrences)
    template = template.replaceAll('{{TITLE}}', pageConfig.title);
    template = template.replaceAll('{{META_DESCRIPTION}}', pageConfig.metaDescription);
    template = template.replaceAll('{{META_KEYWORDS}}', pageConfig.metaKeywords);
    template = template.replaceAll('{{AUTHOR}}', seoConfig.author);
    template = template.replaceAll('{{SITE_NAME}}', seoConfig.siteName);
    template = template.replaceAll('{{ADDITIONAL_HEAD}}', metaTags);
    template = template.replaceAll('{{MAIN_CONTENT}}', content);
    template = template.replaceAll('{{SCRIPTS}}', pageScripts[pageName]);

    template = template.replace('{{NAVIGATION}}', () => menu);

    // Write generated page
    const outputPath = path.join(__dirname, `${pageName}.html`);
    fs.writeFileSync(outputPath, template);

    console.log(`✓ Generated ${pageName}.html`);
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
        { name: 'links', priority: '0.7', changefreq: 'monthly' }
    ];

    const lastmod = new Date().toISOString().split('T')[0];

    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

    pages.forEach(page => {
        if (page.name === 'links' && externalLinks) return;
        const url = page.name === 'index'
            ? seoConfig.baseUrl
            : `${seoConfig.baseUrl}${page.name}.html`;

        sitemap += `    <url>
        <loc>${url}</loc>
        <lastmod>${lastmod}</lastmod>
        <changefreq>${page.changefreq}</changefreq>
        <priority>${page.priority}</priority>
    </url>
`;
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
const pages = ['index', 'summary', 'about', 'cv', 'projects', 'links'];
pages.forEach(pageName => {
    generatePage(pageName);
});

// Generate sitemap
generateSitemap();

// Package only public files into a fresh directory for GitHub Pages.
if (process.argv.includes('--pages')) {
    const out = path.join(__dirname, '_site');
    fs.mkdirSync(out);
    const analytics = seoConfig.analytics;
    const track = analytics?.repository && analytics.repository === process.env.GITHUB_REPOSITORY
        && analytics.origin === new URL(seoConfig.baseUrl).origin && analytics.token;
    for (const page of pages) {
        const file = page + '.html';
        let html = fs.readFileSync(path.join(__dirname, file), 'utf8');
        if (track && !(page === 'links' && externalLinks)) {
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
