// Run: node --test tests/*.test.js
// Checks the data files, the page script helpers, the page generator and the
// sync protection list. Uses only Node's built-in test runner (no dependencies).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PERIOD = /^\d{4}\.\d{2} - (\d{4}\.\d{2}|Present)$/;
const GENERATED_PAGES = ['index', 'summary', 'about', 'cv', 'projects', 'links', 'privacy'];
const BOTH = { current: 'en', available: ['en', 'ja'] };

function loadData(name) {
    const context = { window: {} };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', 'common.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', `${name}.js`), 'utf8'), context);
    return context.window;
}

function loadPageScript(lang) {
    const context = {
        window: {
            location: { search: `?lang=${lang}` },
            commonData: { lang: { available: ['en', 'ja'], current: 'en' } },
        },
        localStorage: { getItem: () => null, setItem: () => {} },
        document: { addEventListener: () => {} },
        URLSearchParams,
        console,
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'pages-unified.js'), 'utf8'), context);
    return context;
}

// The languages this site serves. A fork may use only one of them.
const SITE_LANG = loadData('home').commonData.lang ?? BOTH;

function bilingual(value) {
    return value && typeof value === 'object'
        && SITE_LANG.available.every(lang => typeof value[lang] === 'string' && value[lang].trim() !== '');
}

// Copy the repo (without .git) to a temp dir so the generator never touches the real files.
// Template tests use both languages whatever this site uses; pass null to keep its own setting.
function scratchCopy(lang = BOTH) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-test-'));
    fs.cpSync(ROOT, dir, {
        recursive: true,
        filter: src => !path.relative(ROOT, src).split(path.sep).some(part => part === '_site' || part === '.git' || part === 'node_modules'),
    });
    if (lang) setLang(dir, lang);
    return dir;
}

function setLang(dir, lang) {
    fs.appendFileSync(path.join(dir, 'data/common.js'), `\nwindow.commonData.lang = ${JSON.stringify(lang)};\n`);
}

function isRedirect(html) {
    return html.includes('http-equiv="refresh"');
}

function generate(dir) {
    return execFileSync(process.execPath, ['generate-pages.js'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function filterButtons(html) {
    return [...html.matchAll(/<button class="filter-btn" data-category="([^"]*)">([^<]*)<\/button>/g)].map(m => m[1]);
}

function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- data ----------

test('projects: categories are valid, at most 3 per project, texts are bilingual, images exist', () => {
    const { projectCategories, projectsData } = loadData('projects');
    assert.ok(Array.isArray(projectCategories) && projectCategories.length > 0);
    assert.equal(new Set(projectCategories).size, projectCategories.length, 'duplicate category names');

    const names = new Set();
    for (const project of projectsData) {
        const label = project.name?.en;
        assert.ok(bilingual(project.name), `name must have en/ja: ${label}`);
        assert.ok(bilingual(project.description), `description must have en/ja: ${label}`);
        assert.ok(!names.has(label), `duplicate project: ${label}`);
        names.add(label);

        assert.ok(Array.isArray(project.categories) && project.categories.length >= 1, `no category: ${label}`);
        assert.ok(project.categories.length <= 3, `more than 3 categories: ${label}`);
        assert.equal(new Set(project.categories).size, project.categories.length, `repeated category: ${label}`);
        for (const category of project.categories) {
            assert.ok(projectCategories.includes(category), `unknown category "${category}" in ${label}`);
        }

        for (const url of [project.liveUrl, project.githubUrl]) {
            if (url === null || url === undefined) continue;
            assert.ok(/^https:\/\//.test(url) || fs.existsSync(path.join(ROOT, url)), `bad link in ${label}: ${url}`);
        }
        if (project.image && !/^https:\/\//.test(project.image)) {
            assert.ok(fs.existsSync(path.join(ROOT, project.image)), `missing image for ${label}: ${project.image}`);
        }
    }
    assert.ok(projectCategories.every(c => projectsData.some(p => p.categories.includes(c))), 'a category has no project');
});

test('cv and summary: periods use "YYYY.MM - YYYY.MM" or "YYYY.MM - Present", texts are bilingual', () => {
    const { cvData } = loadData('cv');
    const summary = loadData('summary');
    const summaryData = Object.values(summary).find(v => v && Array.isArray(v.experience));
    assert.ok(summaryData, 'summary data not found');

    for (const item of [...cvData.experience, ...cvData.education, ...summaryData.experience, ...summaryData.education]) {
        assert.match(item.period, PERIOD, `bad period: ${item.period}`);
    }
    for (const item of cvData.experience) {
        assert.ok(bilingual(item.company) && bilingual(item.position) && bilingual(item.description), `experience must be bilingual: ${item.company?.en}`);
    }
    for (const item of summaryData.experience) {
        assert.ok(bilingual(item.company) && bilingual(item.role) && bilingual(item.description), `summary experience must be bilingual: ${item.company?.en}`);
    }
    const awards = Object.values(cvData.awards).flat();
    for (const item of [...awards, ...cvData.certifications]) {
        assert.ok(bilingual(item.title), `title must be bilingual: ${item.title?.en}`);
        if (!SITE_LANG.available.includes('ja')) continue;
        assert.ok(!/[ぁ-んァ-ヶ一-龠][^()]*\(|\([^()]*[ぁ-んァ-ヶ一-龠]/.test(item.title.ja), `use full-width parentheses in Japanese: ${item.title.ja}`);
    }
});

test('summary: achievements are listed newest first, About Me and skills are bilingual, Links points to the Links page', () => {
    const summaryData = Object.values(loadData('summary')).find(v => v && Array.isArray(v.experience));
    assert.ok(Array.isArray(summaryData.topAchievements), 'topAchievements should be an array of { date, en, ja }');
    const dates = summaryData.topAchievements.map(item => item.date);
    for (const item of summaryData.topAchievements) {
        assert.match(item.date, /^\d{4}\.\d{2}$/, `bad achievement date: ${item.date}`);
        assert.ok(bilingual(item), `achievement must be bilingual: ${item.date}`);
    }
    assert.deepEqual(Array.from(dates), Array.from(dates).sort().reverse(), 'achievements must be newest first');
    assert.ok(bilingual(summaryData.aboutMe), 'aboutMe must be bilingual');
    if (SITE_LANG.available.length > 1) assert.equal(summaryData.aboutMe.ja.split('\n\n').length, summaryData.aboutMe.en.split('\n\n').length, 'aboutMe paragraphs must match in en/ja');
    for (const group of summaryData.skills) {
        assert.ok(bilingual(group.category) && group.items.length > 0, `skill group needs en/ja and items: ${group.category?.en}`);
    }
    assert.ok(bilingual(summaryData.linksPage), 'linksPage text must be bilingual');
    const educationDetails = summaryData.education.map(item => (typeof item.details === 'string' ? item.details : item.details.ja ?? ''));
    for (const detail of educationDetails) assert.ok(!/、/.test(detail), `use "・" between facts: ${detail}`);
});

// ---------- page script helpers ----------

test('experience sort: ongoing first, then end date newest first, ties by start date', () => {
    const { sortItemsByPeriodEndDesc } = loadPageScript('en');
    const sorted = sortItemsByPeriodEndDesc([
        { id: 'old', period: '2020.01 - 2021.06' },
        { id: 'tieOlderStart', period: '2022.01 - 2024.06' },
        { id: 'ongoingOld', period: '2019.04 - Present' },
        { id: 'tieNewerStart', period: '2023.07 - 2024.06' },
        { id: 'ongoingNew', period: '2025.05 - Present' },
        { id: 'latestEnd', period: '2024.09 - 2025.12' },
    ]).map(item => item.id);
    // arrays from the vm context have another prototype, so compare as plain arrays
    assert.deepEqual(Array.from(sorted), ['ongoingNew', 'ongoingOld', 'latestEnd', 'tieNewerStart', 'tieOlderStart', 'old']);
});

test('experience sort on the real data puts the ongoing role first and ends are non-increasing', () => {
    const { sortItemsByPeriodEndDesc, extractPeriodEnd } = loadPageScript('en');
    const { cvData } = loadData('cv');
    const sorted = sortItemsByPeriodEndDesc(cvData.experience);
    const ends = sorted.map(item => extractPeriodEnd(item.period));
    for (let i = 1; i < ends.length; i++) assert.ok(ends[i - 1] >= ends[i], `out of order at ${sorted[i].period}`);
    if (cvData.experience.some(item => /Present$/.test(item.period))) assert.match(sorted[0].period, /Present$/);
});

test('withNote: full-width parentheses in Japanese, half-width in English', () => {
    assert.equal(loadPageScript('ja').withNote('ラベル', '補足'), 'ラベル（補足）');
    assert.equal(loadPageScript('en').withNote('Label', 'note'), 'Label (note)');
});

// ---------- generator ----------

test('generator: committed pages are up to date and filter buttons match the categories', t => {
    const dir = scratchCopy(null);
    try {
        generate(dir);
        for (const lang of SITE_LANG.available) {
            for (const page of GENERATED_PAGES) {
                const file = (lang === SITE_LANG.current ? '' : lang + '/') + page + '.html';
                // The first sync from an older template cannot commit a new language directory.
                // Deployment generates it, so report it here instead of blocking the fork.
                if (file.includes('/') && !fs.existsSync(path.join(ROOT, file))) {
                    t.diagnostic(`${file} is not committed yet: git add ${lang}`);
                    continue;
                }
                assert.equal(fs.readFileSync(path.join(dir, file), 'utf8'), fs.readFileSync(path.join(ROOT, file), 'utf8'),
                    `${file} is stale: run node generate-pages.js and commit`);
            }
        }
        const seo = require(path.join(dir, 'data', 'seo-config.js'));
        const sitemap = fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
        const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]).sort();
        const expected = GENERATED_PAGES.filter(page => page !== 'links' ||
            !fs.readFileSync(path.join(dir, 'links.html'), 'utf8').includes('http-equiv="refresh"'))
            .flatMap(page => SITE_LANG.available.map(lang =>
            seo.baseUrl + (lang === SITE_LANG.current ? '' : lang + '/') + (page === 'index' ? '' : page + '.html'))).sort();
        assert.deepEqual(locs, expected, 'sitemap.xml must list every page under baseUrl');
        assert.equal(fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'), sitemap, 'sitemap.xml is stale');
        const { projectCategories } = loadData('projects');
        assert.deepEqual(filterButtons(fs.readFileSync(path.join(dir, 'projects.html'), 'utf8')), Array.from(projectCategories, escapeHtml));
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('generator: filter buttons follow category changes, with escaping, CRLF and zero buttons', () => {
    const dir = scratchCopy();
    try {
        const dataPath = path.join(dir, 'data', 'projects.js');
        const contentPath = path.join(dir, 'content', 'projects-content.html');
        const setCategories = list => fs.writeFileSync(dataPath, fs.readFileSync(dataPath, 'utf8')
            .replace(/window\.projectCategories = \[[^\]]*\];/, `window.projectCategories = ${JSON.stringify(list)};`));
        const buttons = () => filterButtons(fs.readFileSync(path.join(dir, 'projects.html'), 'utf8'));

        setCategories(['A & B', 'Say "hi" <x>']);
        generate(dir);
        assert.deepEqual(buttons(), ['A &amp; B', 'Say &quot;hi&quot; &lt;x&gt;']);

        fs.writeFileSync(contentPath, fs.readFileSync(contentPath, 'utf8').replace(/\r?\n/g, '\r\n'));
        setCategories(['One', 'Two']);
        generate(dir);
        assert.deepEqual(buttons(), ['One', 'Two']);
        assert.ok(fs.readFileSync(path.join(dir, 'projects.html'), 'utf8').includes('data-category="Two">Two</button>\r\n'));

        fs.writeFileSync(contentPath, fs.readFileSync(contentPath, 'utf8')
            .replace(/[ \t]*<button class="filter-btn" data-category="(?!all")[^"]*">[^<]*<\/button>\r?\n/g, ''));
        setCategories(['Only']);
        generate(dir);
        assert.deepEqual(buttons(), ['Only']);

        setCategories([]);
        generate(dir);
        assert.deepEqual(buttons(), []);
        assert.ok(fs.readFileSync(path.join(dir, 'projects.html'), 'utf8').includes('data-category="all">All</button>'));
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('generator: missing projectCategories leaves the buttons unchanged and warns', () => {
    const dir = scratchCopy();
    try {
        const dataPath = path.join(dir, 'data', 'projects.js');
        fs.writeFileSync(dataPath, fs.readFileSync(dataPath, 'utf8').replace(/window\.projectCategories = /, 'const unusedCategories = '));
        const before = filterButtons(fs.readFileSync(path.join(dir, 'content', 'projects-content.html'), 'utf8'));
        const run = spawnSync(process.execPath, ['generate-pages.js'], { cwd: dir, encoding: 'utf8' });
        assert.equal(run.status, 0);
        assert.deepEqual(filterButtons(fs.readFileSync(path.join(dir, 'projects.html'), 'utf8')), before);
        assert.match(run.stderr, /projectCategories not found/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

// ---------- sync protection list ----------

test('.gitattributes keeps data and colors, and lets template code sync', () => {
    // Isolated temp repo holding only .gitattributes: works without a git checkout and ignores global git config
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-attr-'));
    const env = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_NOSYSTEM: '1' };
    execFileSync('git', ['init', '-q'], { cwd: dir, env });
    fs.copyFileSync(path.join(ROOT, '.gitattributes'), path.join(dir, '.gitattributes'));
    const attr = file => execFileSync('git', ['check-attr', 'merge', '--', file], { cwd: dir, env, encoding: 'utf8' }).trim().split(': ').pop();
    try {
    for (const kept of ['data/projects.js', 'data/new-file.js', 'css/palette.css', 'assets/photo.jpg', 'resume/resume-en.pdf', 'robots.txt', 'sitemap.xml', 'index.html', 'projects.html', 'ja/about.html']) {
        assert.equal(attr(kept), 'ours', `${kept} must be protected (merge=ours)`);
    }
    for (const synced of ['js/pages-unified.js', 'js/utils/html-generator.js', 'generate-pages.js', 'template-base.html', 'content/projects-content.html', 'css/style.css', 'sync-template.sh', 'tests/portfolio.test.js']) {
        assert.notEqual(attr(synced), 'ours', `${synced} must NOT be protected (it is template code)`);
    }
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('menu and Summary follow one Links href, including HTTPS queries', () => {
    const dir = scratchCopy();
    try {
        const file = path.join(dir, 'data/common.js');
        const original = fs.readFileSync(file, 'utf8');
        // Simulate a renamed label and reordered menu, including older data without IDs.
        const configure = href => fs.writeFileSync(file, original + `
            window.commonData.navigation = [
                { id: 'links', name: 'リンク集', href: ${JSON.stringify(href)} },
                { name: 'Summary', href: 'summary.html' }
            ];`);
        for (const href of ['https://links.example.com/?a=1&b=2', 'links.html']) {
            configure(href);
            generate(dir);
            const external = href.startsWith('https:');
            for (const page of GENERATED_PAGES) {
                const html = fs.readFileSync(path.join(dir, page + '.html'), 'utf8');
                if (page === 'links' && external) {
                    assert.ok(html.includes(`http-equiv="refresh" content="0; url=${escapeHtml(href)}"`));
                    assert.ok(html.includes(`rel="canonical" href="${escapeHtml(href)}"`));
                } else {
                    assert.ok(html.includes(`href="${escapeHtml(href)}" class="nav-link hover-lift">リンク集</a>`));
                }
            }
            assert.equal(fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8').includes('/links.html</loc>'), !external);
            const ctx = loadPageScript('ja');
            vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
            assert.equal(ctx.navHref('Links'), external ? escapeHtml(href) : 'ja/links.html');
            assert.equal(ctx.navHref('Summary'), 'ja/summary.html');
        }
        configure('javascript:alert(1)');
        assert.throws(() => generate(dir), /Invalid navigation href/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('contact addresses follow profile.email', () => {
    const ctx = vm.createContext({ window: {} });
    const load = name => vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', name + '.js'), 'utf8'), ctx);
    load('common');
    const shared = Object.hasOwn(ctx.window.commonData.profile, 'email');
    const email = 'contact@example.com';
    if (shared) ctx.window.commonData.profile.email = email;
    for (const name of ['home', 'links', 'summary']) load(name);
    const { homeData, linksData, summaryData } = ctx.window;
    if (!shared) {
        // Existing forks keep all their own data files, including independent contact settings.
        assert.ok(!JSON.stringify([homeData, linksData, summaryData]).includes('mailto:undefined'));
        return;
    }
    const url = 'mailto:' + email;
    const mailLinks = [homeData.hero.cta?.contact, ...summaryData.socialLinks ?? [], ...linksData.contact ?? []]
        .filter(link => link?.url?.startsWith('mailto:'));
    for (const link of mailLinks) {
        assert.equal(link.url, url);
        if (link.username) assert.equal(link.username, email);
        if (linksData.contact?.includes(link)) {
            assert.equal(link.title.ja, email);
            assert.equal(link.title.en, email);
        }
    }
});

test('Links resolves by path, permits relative navigation on HTTP, and avoids self redirects', () => {
    const dir = scratchCopy();
    try {
        const file = path.join(dir, 'data/common.js');
        const original = fs.readFileSync(file, 'utf8');
        for (const [base, href, redirect] of [
            ['http://localhost:8080/demo/', 'links.html', false],
            ['https://user.github.io/portfolio/', 'https://user.github.io/linkcard/', true],
            ['https://user.github.io/portfolio/', 'https://user.github.io/portfolio/links.html?lang=ja#top', false],
        ]) {
            fs.appendFileSync(path.join(dir, 'data/seo-config.js'), '\nmodule.exports.baseUrl = ' + JSON.stringify(base) + ';');
            fs.writeFileSync(file, original + '\nwindow.commonData.navigation = ' + JSON.stringify([
                {name:'Home', href:'index.html'}, {name:'Links', href},
            ]) + ';');
            generate(dir);
            const html = fs.readFileSync(path.join(dir, 'links.html'), 'utf8');
            assert.equal(html.includes('http-equiv="refresh"'), redirect);
            assert.equal(fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8').includes(base + 'links.html</loc>'), !redirect);
        }
        fs.appendFileSync(file, "\nwindow.commonData.navigation[1].href = 'http://external.example/';");
        assert.throws(() => generate(dir), /Invalid navigation href/);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('Pages publishes only site files and scopes analytics to repository and origin', () => {
    for (const [repository, origin, count] of [
        ['owner/site', 'https://example.org', 1],
        ['fork/site', 'https://example.org', 0],
        ['owner/site', 'https://elsewhere.example', 0],
    ]) {
        const dir = scratchCopy();
        try {
            fs.appendFileSync(path.join(dir, 'data/seo-config.js'), `
                module.exports.baseUrl = 'https://example.org/';
                module.exports.analytics = { repository: 'owner/site', origin: '${origin}', token: 'test' };`);
            execFileSync(process.execPath, ['generate-pages.js', '--pages'], {
                cwd: dir, env: {...process.env, GITHUB_REPOSITORY: repository},
            });
            const out = path.join(dir, '_site');
            assert.deepEqual(fs.readdirSync(out).sort(), [
                ...GENERATED_PAGES.map(page => page + '.html'),
                'assets', 'css', 'data', 'ja', 'js', 'resume', 'robots.txt', 'sitemap.xml',
            ].sort());
            for (const page of GENERATED_PAGES) {
                const html = fs.readFileSync(path.join(out, page + '.html'), 'utf8');
                assert.ok(fs.existsSync(path.join(out, 'ja', page + '.html')));
                if (!isRedirect(html)) {
                    const ja = fs.readFileSync(path.join(out, 'ja', page + '.html'), 'utf8');
                    assert.ok(ja.includes('<html lang="ja">'));
                    assert.ok(ja.includes('<base href="../">'));
                    for (const version of [html, ja]) {
                        assert.ok(version.includes('hreflang="en"'));
                        assert.ok(version.includes('hreflang="ja"'));
                    }
                    assert.equal((ja.match(/data-cf-beacon/g) || []).length, count);
                }
                assert.equal((html.match(/data-cf-beacon/g) || []).length, html.includes('http-equiv="refresh"') ? 0 : count);
            }
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    }
});

test('home contact dialog handles simple email addresses and preserves other CTA targets', () => {
    const { contactAddress } = loadPageScript('en');
    assert.equal(contactAddress('mailto:hello+work@example.org'), 'hello+work@example.org');
    for (const url of [undefined, 'mailto:', 'mailto:hello@example.org?subject=Work', 'https://example.org/contact']) {
        assert.equal(contactAddress(url), '');
    }
});

test('?lang= wins over the document, which wins over lang.current; unavailable languages are ignored', () => {
    const ctx = loadPageScript('ja');
    const resolve = (lang, htmlLang, search) => {
        ctx.window.commonData.lang = lang;
        ctx.document.documentElement = { lang: htmlLang };
        ctx.window.location.search = search;
        return ctx.resolveLang();
    };
    assert.equal(resolve(BOTH, 'en', '?lang=ja'), 'ja');
    assert.equal(resolve(BOTH, 'en', ''), 'en');
    assert.equal(resolve(BOTH, 'ja', ''), 'ja');
    assert.equal(resolve(BOTH, 'en-US', ''), 'en');
    assert.equal(resolve(BOTH, 'en', '?lang=fr'), 'en');
    assert.equal(resolve({ current: 'en', available: ['en'] }, 'ja', '?lang=ja'), 'en');
    assert.equal(resolve({ current: 'ja', available: ['ja'] }, 'ja', '?lang=en'), 'ja');
});

test('changing language keeps other parameters and the hash, and drops ?lang=', () => {
    const ctx = loadPageScript('ja');
    ctx.URL = URL;
    ctx.window.location = { search: '?lang=ja&utm_source=x', hash: '#story' };
    let target;
    ctx.location = { replace: url => { target = url; } };
    ctx.openLanguage({ href: 'https://example.com/portfolio/ja/about.html' });
    assert.equal(target, 'https://example.com/portfolio/ja/about.html?utm_source=x#story');
});

test('Japanese project cards retain local language and external URLs', () => {
    const ctx = loadPageScript('ja');
    for (const url of ['index.html', 'https://example.com/index.html', undefined]) {
        const item = ctx.localizeProject({ liveUrl: url, name: 'a', description: 'b' });
        assert.equal(item.liveUrl, url === 'index.html' ? 'ja/index.html' : url);
    }
});

test('home keywords may be shared labels or { en, ja }', () => {
    const keywords = ['Data Science', { en: 'Music', ja: '音楽' }];
    assert.deepEqual(keywords.map(loadPageScript('en').getText), ['Data Science', 'Music']);
    assert.deepEqual(keywords.map(loadPageScript('ja').getText), ['Data Science', '音楽']);
});

// Every language setting, on a domain root and in a subdirectory
for (const [label, lang] of [
    ['English only', { current: 'en', available: ['en'] }],
    ['Japanese only', { current: 'ja', available: ['ja'] }],
    ['both, English first', BOTH],
    ['both, Japanese first', { current: 'ja', available: ['en', 'ja'] }],
]) {
    test(`languages (${label}): pages, canonical, hreflang, switcher, metadata and sitemap agree`, () => {
        const dir = scratchCopy(lang);
        try {
            for (const other of ['en', 'ja']) fs.rmSync(path.join(dir, other), { recursive: true, force: true });
            const base = 'https://user.example/portfolio/';
            fs.appendFileSync(path.join(dir, 'data/seo-config.js'), `
                module.exports.baseUrl = '${base}';
                module.exports.pages.about = { title: 'Shared title', metaDescription: 'Shared text', metaKeywords: 'k', ogImage: 'a.jpg' };
                module.exports.pages.cv = { title: 'CV en', metaDescription: 'Text en', metaKeywords: 'k', ogImage: 'a.jpg',
                    ja: { title: 'CV ja', metaDescription: 'Text ja' } };`);
            execFileSync(process.execPath, ['generate-pages.js', '--pages'], { cwd: dir, stdio: 'pipe' });

            const prefix = code => (code === lang.current ? '' : code + '/');
            const url = (code, page) => base + prefix(code) + (page === 'index' ? '' : page + '.html');
            const locs = [...fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)</g)].map(m => m[1]);
            const expected = [];
            for (const code of ['en', 'ja']) {
                const served = lang.available.includes(code) && code !== lang.current;
                assert.equal(fs.existsSync(path.join(dir, code)), served, `${code}/ directory`);
                assert.equal(fs.existsSync(path.join(dir, '_site', code)), served, `_site/${code}/ directory`);
            }
            for (const code of lang.available) {
                for (const page of GENERATED_PAGES) {
                    const html = fs.readFileSync(path.join(dir, '_site', prefix(code), page + '.html'), 'utf8');
                    assert.ok(html.includes(`<html lang="${code}">`));
                    if (isRedirect(html)) continue;
                    expected.push(url(code, page));
                    assert.equal(html.match(/rel="canonical" href="([^"]*)"/)[1], url(code, page));
                    assert.equal(html.match(/og:url" content="([^"]*)"/)[1], url(code, page));
                    assert.equal(html.match(/og:locale" content="([^"]*)"/)[1], { en: 'en_US', ja: 'ja_JP' }[code]);
                    const single = lang.available.length === 1;
                    const alternates = [...html.matchAll(/rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)].map(m => [m[1], m[2]]);
                    assert.deepEqual(alternates, single ? [] : [...lang.available.map(other => [other, url(other, page)]),
                        ['x-default', url(lang.current, page)]]);

                    // Resolve relative links as a browser does, including <base>
                    const documentUrl = new URL(html.match(/<base href="([^"]*)"/)?.[1] ?? '', url(code, page));
                    const switcher = [...html.matchAll(/<a href="([^"]*)" class="lang-btn[^>]*data-lang="([^"]*)"/g)]
                        .map(m => [m[2], new URL(m[1], documentUrl).href]);
                    assert.deepEqual(switcher, single ? [] : lang.available.map(other => [other, url(other, page)]));
                    assert.equal((html.match(/aria-current="true"/g) ?? []).length, single ? 0 : 1);
                }
                const read = page => fs.readFileSync(path.join(dir, prefix(code), page + '.html'), 'utf8');
                for (const key of ['<title>', 'og:title" content="', 'twitter:title" content="']) {
                    assert.ok(read('about').includes(key + 'Shared title'), 'settings without ja keep working');
                    assert.ok(read('cv').includes(key + 'CV ' + code));
                }
                assert.ok(read('cv').includes(`og:description" content="Text ${code}"`));
            }
            assert.deepEqual(locs.sort(), expected.sort());
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });
}

test('languages: unsupported or contradictory settings stop the generator with a clear message', () => {
    for (const [lang, message] of [
        [{ current: 'en', available: ['en', 'fr'] }, /Unsupported lang\.available/],
        [{ current: 'en', available: [] }, /Unsupported lang\.available/],
        [{ current: 'en', available: ['ja'] }, /not listed in lang\.available/],
    ]) {
        const dir = scratchCopy(lang);
        try {
            assert.throws(() => generate(dir), message);
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    }
});

test('generator: warns about a new language directory and about pages it no longer writes, without deleting them', () => {
    const dir = scratchCopy();
    const run = () => spawnSync(process.execPath, ['generate-pages.js'], { cwd: dir, encoding: 'utf8' });
    try {
        for (const lang of ['en', 'ja']) fs.rmSync(path.join(dir, lang), { recursive: true, force: true });
        assert.match(run().stderr, /git add ja/);
        assert.equal(run().stderr, '');
        setLang(dir, { current: 'en', available: ['en'] });
        assert.match(run().stderr, /safe to delete: ja\/index\.html/);
        assert.ok(fs.existsSync(path.join(dir, 'ja/index.html')));
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('generate-pages.js and sync-template.sh look for the same generated mark', () => {
    const mark = file => fs.readFileSync(path.join(ROOT, file), 'utf8').match(/^(?:const )?GENERATED_MARK ?= ?'(.+)'/m)?.[1];
    assert.ok(mark('generate-pages.js'));
    assert.equal(mark('sync-template.sh'), mark('generate-pages.js'));
});

test('generator: never overwrites or calls deletable a page the fork made in ja/', () => {
    const dir = scratchCopy();
    const own = path.join(dir, 'ja/about.html');
    const run = () => spawnSync(process.execPath, ['generate-pages.js'], { cwd: dir, encoding: 'utf8' });
    try {
        generate(dir);
        fs.writeFileSync(own, 'my own page');
        const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
        fs.appendFileSync(path.join(dir, 'template-base.html'), '<!-- changed -->');
        const blocked = run();
        assert.notEqual(blocked.status, 0);
        assert.match(blocked.stderr, /Not written by generate-pages\.js: ja\/about\.html\./);
        assert.equal(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), index, 'nothing is written when it stops');

        setLang(dir, { current: 'en', available: ['en'] });
        const single = run();
        assert.equal(single.status, 0);
        assert.match(single.stderr, /safe to delete: ja\/index\.html/);
        assert.doesNotMatch(single.stderr, /ja\/about\.html/);
        assert.equal(fs.readFileSync(own, 'utf8'), 'my own page');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('Japanese pages prefix generated pages only, not a page the fork added', () => {
    const dir = scratchCopy();
    try {
        fs.appendFileSync(path.join(dir, 'data/common.js'), `
            window.commonData.navigation = [{ name: 'Blog', href: 'blog.html' }, { name: 'About', href: 'about.html#top' }];`);
        generate(dir);
        const html = fs.readFileSync(path.join(dir, 'ja/index.html'), 'utf8');
        assert.ok(html.includes('href="blog.html" class="nav-link'));
        assert.ok(html.includes('href="ja/about.html#top" class="nav-link'));
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('structured data follows the page language and keeps older plain strings', () => {
    const data = { '@type': 'Person', name: 'A', jobTitle: { en: 'Student', ja: '学生' }, sameAs: ['https://example.com/'] };
    assert.equal(JSON.stringify(loadPageScript('ja').localizeStructuredData(data)),
        '{"@type":"Person","name":"A","jobTitle":"学生","sameAs":["https://example.com/"]}');
    assert.equal(loadPageScript('en').localizeStructuredData(data).jobTitle, 'Student');
});

test('home, summary and projects expose content before JavaScript runs', () => {
    const html = page => fs.readFileSync(path.join(ROOT, page + '.html'), 'utf8');
    assert.match(html('index'), /id="hero-name">[^<]+<\/h1>/);
    assert.match(html('index'), /id="hero-cta">.*summary\.html.*projects\.html/);
    assert.match(html('summary'), /<noscript>[\s\S]*<li>[^<]+<\/li>/);
    assert.match(html('projects'), /<noscript>[\s\S]*<a href="https:/);
});

test('mobile menu focuses the first link, wraps Tab and closes on Escape', () => {
    const listeners = {};
    const menu = { classList: { toggle: (_, value) => menu.open = value, contains: () => menu.open },
        querySelector: () => link };
    const navbar = { addEventListener: (key, fn) => listeners[key] = fn, querySelector: () => logo };
    const toggle = { ...navbar, closest: () => navbar, classList: { toggle() {} },
        setAttribute: (key, value) => toggle[key] = value };
    const document = { querySelectorAll: () => [], getElementById: id => id === 'nav-menu' ? menu : toggle };
    const logo = {}, link = {};
    for (const el of [logo, link, toggle]) el.focus = () => document.activeElement = el;
    const window = { location: { pathname: '/' }, addEventListener() {}, matchMedia: () => ({ addEventListener() {} }) };
    const source = fs.readFileSync(path.join(ROOT, 'js/utils/dom-helpers.js'), 'utf8');
    vm.runInNewContext(source + '\nnew PageBase().initializeNavigation()', { document, window });
    listeners.click();
    assert.equal(document.activeElement, link);
    assert.equal(toggle['aria-expanded'], 'true');
    toggle.focus();
    listeners.keydown({ key: 'Tab', preventDefault() {} });
    assert.equal(document.activeElement, logo);
    listeners.keydown({ key: 'Escape' });
    assert.equal(document.activeElement, toggle);
    assert.equal(toggle['aria-expanded'], 'false');
});

test('PDF downloads tolerate servers rejecting HEAD, but hide missing files', async () => {
    const ctx = loadPageScript('en');
    for (const status of [405, 501, 404]) {
        ctx.fetch = async () => ({ ok: false, status });
        assert.equal(await ctx.checkFileExists('test.pdf'), status !== 404);
    }
});

test('current GPA agrees across CV, summary and both languages', () => {
    const cv = loadData('cv').cvData.education[0].description;
    const summary = loadData('summary').summaryData.education[0].details;
    const grades = [cv.en, cv.ja, summary.en, summary.ja].map(text => text.match(/GPA ([\d.]+)/)?.[1]);
    assert.equal(new Set(grades).size, 1);
});

test('mobile menu does not animate visibility while moving keyboard focus', () => {
    const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
    assert.match(css, /\.nav-menu\.active\s*\{[^}]*transition-property: left;[^}]*visibility: visible;/);
});
