// Animation and configuration constants
const ANIMATION_DELAYS = {
    PAGE_TITLE: 200,
    SECTION_BASE: 400,
    SECTION_STORY: 500,
    SECTION_STRENGTHS: 550,
    SECTION_TIMELINE: 600,
    SECTION_INTERESTS: 700,
    LINKS_SECTION: 200,
    PROJECT_FILTER: 200
};

const FILTER_CONFIG = {
    NO_RESULTS_THRESHOLD: 0,
    REFLOW_DELAY: 10
};

const EMPTY_STATE_CONFIG = {
    message: 'No items found.',
    icon: 'fas fa-inbox'
};

// Reuse the same destinations as the generated menu, including external Links.
function localizedHref(href) {
    const lang = getCurrentLang();
    if (!href || lang === getRootLang()) return href;
    return /^(index|about|projects|summary|cv|links)\.html(?:[?#]|$)/.test(href) ? lang + '/' + href : href;
}

function navHref(name) {
    const entry = window.commonData.navigation.find(item => (item.id ?? item.name.toLowerCase()) === name.toLowerCase());
    const href = entry?.href ?? name.toLowerCase() + '.html';
    const localized = localizedHref(href);
    return localized.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

// ===== LANGUAGE SYSTEM =====
let resolvedLang = null;

// The language served from the site root. The others live in ja/ or en/.
function getRootLang() {
    return window.commonData?.lang?.current || 'en';
}

function getDocumentLang() {
    return document.documentElement?.lang?.split('-')[0];
}

function resolveLang() {
    const available = window.commonData?.lang?.available || ['en', 'ja'];

    // ?lang=en / ?lang=ja wins, so a shared link always opens in the intended language
    const requested = new URLSearchParams(window.location.search).get('lang');
    if (requested && available.includes(requested)) {
        return requested;
    }

    return available.includes(getDocumentLang()) ? getDocumentLang() : getRootLang();
}

function getCurrentLang() {
    if (!resolvedLang) resolvedLang = resolveLang();
    return resolvedLang;
}

function getText(obj) {
    if (typeof obj === 'string') return obj; // Fixed text
    const lang = getCurrentLang();
    return obj[lang] || obj['en'] || obj['ja'] || ''; // Fallback chain
}

// "label (note)" in English, "label（note）" in Japanese (full-width parentheses)
function withNote(label, note) {
    return getCurrentLang() === 'ja' ? `${label}（${note}）` : `${label} (${note})`;
}

function extractChronologyValue(value) {
    if (!value || typeof value !== 'string') return Number.NEGATIVE_INFINITY;

    const match = value.match(/(\d{4})(?:\.(\d{1,2}))?/);
    if (!match) return Number.NEGATIVE_INFINITY;

    const year = parseInt(match[1], 10);
    const month = match[2] ? parseInt(match[2], 10) : 0;
    return (year * 100) + month;
}

function sortItemsByDateDesc(items, field = 'date') {
    return [...items].sort((a, b) => {
        const aValue = extractChronologyValue(a[field]);
        const bValue = extractChronologyValue(b[field]);
        return bValue - aValue;
    });
}

function sortItemsByPeriodStartDesc(items) {
    return [...items].sort((a, b) => {
        const aValue = extractChronologyValue(a.period);
        const bValue = extractChronologyValue(b.period);
        return bValue - aValue;
    });
}

function extractPeriodEnd(period) {
    if (!period || typeof period !== 'string') return Number.NEGATIVE_INFINITY;

    const parts = period.split(/\s+-\s+/);
    const end = parts[parts.length - 1];
    if (parts.length > 1 && /present/i.test(end)) return Number.POSITIVE_INFINITY;
    return extractChronologyValue(end);
}

// Ongoing roles first, then by end date (newest first); ties fall back to start date
function sortItemsByPeriodEndDesc(items) {
    return [...items].sort((a, b) => {
        const endDiff = extractPeriodEnd(b.period) - extractPeriodEnd(a.period);
        if (endDiff !== 0 && !Number.isNaN(endDiff)) return endDiff;
        return extractChronologyValue(b.period) - extractChronologyValue(a.period);
    });
}

function sortYearKeysDesc(keys) {
    return [...keys].sort((a, b) => extractChronologyValue(b) - extractChronologyValue(a));
}

// Follow the generated switcher link, keeping other query parameters and the hash.
function openLanguage(link) {
    const url = new URL(link.href);
    const params = new URLSearchParams(window.location.search);
    params.delete('lang'); // It would override the choice just made
    url.search = params.toString();
    url.hash = window.location.hash;
    location.replace(url.toString());
}

function switchLanguage(link) {
    // Add fade-out animation
    document.body.style.opacity = '0.5';
    document.body.style.transition = 'opacity 0.3s ease-in-out';

    setTimeout(() => openLanguage(link), 300);
}

function initLanguageSwitcher() {
    document.querySelectorAll('.lang-btn').forEach(link => {
        link.addEventListener('click', event => {
            // Leave "open in a new tab" and similar clicks to the browser
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            if (link.dataset.lang !== getCurrentLang()) switchLanguage(link);
        });
    });
}

async function initializePage() {
    // Preserve existing shared ?lang= URLs while moving to the matching page.
    if (getCurrentLang() !== getDocumentLang()) {
        const link = document.querySelector(`.lang-btn[data-lang="${getCurrentLang()}"]`);
        if (link) {
            openLanguage(link);
            return;
        }
    }
    const pageName = getCurrentPageName();
    await initializeBase();
    switch (pageName) {
        case 'index': await initHome(); break;
        case 'about': await initAbout(); break;
        case 'summary': await initSummary(); break;
        case 'cv': await initCV(); break;
        case 'projects': await initProjects(); break;
        case 'links': await initLinks(); break;
    }
}

async function initializeBase() {
    const pageBase = new PageBase('current');
    await pageBase.loadCommonComponents();
    initLanguageSwitcher();
    initializeSEO();
    setTimeout(() => {
        const pageTitle = document.querySelector('.page-title');
        if (pageTitle) pageTitle.classList.add('loaded');
    }, ANIMATION_DELAYS.PAGE_TITLE);
}

// Structured data may hold { en, ja } texts anywhere; plain strings stay as they are.
function localizeStructuredData(value) {
    if (Array.isArray(value)) return value.map(localizeStructuredData);
    if (!value || typeof value !== 'object') return value;
    if ('en' in value || 'ja' in value) return getText(value);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localizeStructuredData(item)]));
}

function initializeSEO() {
    if (!window.seoConfig) return;
    const seoConfig = localizeStructuredData(window.seoConfig);
    const languages = window.commonData?.lang?.available || ['en', 'ja'];
    const pageName = getCurrentPageName();
    const head = document.head;
    const personScript = document.createElement('script');
    personScript.type = 'application/ld+json';
    personScript.textContent = JSON.stringify(seoConfig.person);
    head.appendChild(personScript);
    const websiteScript = document.createElement('script');
    websiteScript.type = 'application/ld+json';
    websiteScript.textContent = JSON.stringify({ ...seoConfig.website, inLanguage: languages });
    head.appendChild(websiteScript);
    if (seoConfig.pages[pageName]) {
        const pageScript = document.createElement('script');
        pageScript.type = 'application/ld+json';
        pageScript.textContent = JSON.stringify({
            ...seoConfig.pages[pageName],
            url: document.querySelector('link[rel="canonical"]')?.href,
            inLanguage: getCurrentLang()
        });
        head.appendChild(pageScript);
    }
}

function contactAddress(url) {
    return /^mailto:([^?\s,]+@[^?\s,]+)$/i.exec(url)?.[1] ?? '';
}

function attachContactDialog(container, contact, address) {
    const ja = getCurrentLang() === 'ja';
    const trigger = container.querySelector('[aria-haspopup="dialog"]');
    const dialog = document.createElement('dialog');
    dialog.className = 'contact-dialog';
    dialog.setAttribute('aria-labelledby', 'contact-heading');
    dialog.innerHTML = `
        <form method="dialog"><button aria-label="${ja ? '閉じる' : 'Close'}">×</button></form>
        <h2 id="contact-heading"></h2>
        <span class="contact-address"></span>
        <button type="button" class="btn btn-primary" aria-live="polite">${ja ? 'アドレスをコピー' : 'Copy email address'}</button>
        <div role="status"></div>
        <a target="_blank" rel="noopener noreferrer">${ja ? 'Gmailで作成' : 'Compose in Gmail'}</a>
        <a>${ja ? 'メールアプリで作成' : 'Open email app'}</a>`;
    dialog.querySelector('h2').textContent = getText(contact);
    dialog.querySelector('.contact-address').textContent = address;
    const [gmail, mail] = dialog.querySelectorAll('a');
    gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(address);
    mail.href = contact.url;
    const copy = dialog.querySelector('.btn');
    const status = dialog.querySelector('[role="status"]');
    copy.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(address);
            status.textContent = ja ? 'コピーしました' : 'Copied!';
        } catch {
            status.textContent = ja ? '上のアドレスを選択してコピーしてください。' : 'Select and copy the address above.';
        }
    });
    container.append(dialog);
    trigger.addEventListener('click', () => {
        status.textContent = '';
        dialog.showModal();
    });
}

async function initHome() {
    const { name, subtitle, keywords, cta } = window.homeData.hero;
    const heroName = document.getElementById('hero-name');
    const heroTitle = document.getElementById('hero-title');
    const keywordsList = document.getElementById('keywords-list');
    const heroCta = document.getElementById('hero-cta');
    if (heroName) heroName.textContent = name;
    if (heroTitle) heroTitle.textContent = getText(subtitle);
    if (keywordsList) {
        keywordsList.innerHTML = keywords.map(keyword =>
            `<li class="keyword-item">${getText(keyword)}</li>`
        ).join('');
    }
    if (heroCta && cta) {
        const address = contactAddress(cta.contact?.url);
        heroCta.innerHTML = `
            <a href="${navHref('Summary')}" class="btn btn-primary hover-lift">
                <i class="fas fa-list-ul"></i> ${getText(cta.summary)}
            </a>
            <a href="${navHref('Projects')}" class="btn btn-primary hover-lift">
                <i class="fas fa-briefcase"></i> ${getText(cta.projects)}
            </a>
            ${address ? `<button type="button" aria-haspopup="dialog" class="btn btn-primary hover-lift">
                <i class="fas fa-paper-plane"></i> ${getText(cta.contact)}
            </button>` : cta.contact ? `<a href="${cta.contact.url}" class="btn btn-primary hover-lift" target="_blank" rel="noopener noreferrer">
                <i class="fas fa-paper-plane"></i> ${getText(cta.contact)}
            </a>` : ''}
        `;
        if (address) attachContactDialog(heroCta, cta.contact, address);
    }
    function startParticles() {
        if (!document.getElementById('particles-js') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const rootStyles = getComputedStyle(document.documentElement);
        const primaryColor = rootStyles.getPropertyValue('--primary-color').trim();
        const primaryLight = rootStyles.getPropertyValue('--color-primary-light').trim();
        const accentColors = [primaryColor, '#14b8a6', '#06b6d4', primaryLight];
        particlesJS('particles-js', {
            particles: {
                number: { value: 80, density: { enable: true, value_area: 800 } },
                color: { value: accentColors },
                shape: { type: ['circle', 'triangle'], stroke: { width: 1, color: primaryColor } },
                opacity: { value: 0.4, random: true, anim: { enable: true, speed: 1.5, opacity_min: 0.1, sync: false } },
                size: { value: 4, random: true, anim: { enable: true, speed: 2, size_min: 1, sync: false } },
                line_linked: { enable: true, distance: 120, color: primaryColor, opacity: 0.3, width: 1.5 },
                move: { enable: true, speed: 2, direction: 'none', random: true, straight: false, out_mode: 'out', bounce: false, attract: { enable: true, rotateX: 600, rotateY: 1200 } }
            },
            interactivity: {
                detect_on: 'canvas',
                events: { onhover: { enable: true, mode: 'repulse' }, onclick: { enable: true, mode: 'push' }, resize: true },
                modes: { repulse: { distance: 200, duration: 0.4 }, push: { particles_nb: 4 } }
            },
            retina_detect: true
        });
    }
    if (typeof particlesJS === 'function') startParticles();
    else document.getElementById('particles-library')?.addEventListener('load', startParticles, { once: true });
}

async function initAbout() {
    if (!window.aboutData) {
        console.error('aboutData not loaded');
        return;
    }
    const whoIAmContent = document.getElementById('who-i-am-content');
    if (whoIAmContent) {
        if (window.aboutData.personal) {
            const personalData = {
                ...window.aboutData.personal,
                description: window.aboutData.personal.description.map(item => getText(item))
            };
            whoIAmContent.innerHTML = HTMLGenerator.profileCard(personalData);
        } else {
            showEmptyState(whoIAmContent, {
                type: 'personal',
                icon: EMPTY_STATE_CONFIG.icon,
                message: EMPTY_STATE_CONFIG.message
            });
        }
    }
    const storyContent = document.getElementById('story-content-inner');
    if (storyContent) {
        if (window.aboutData?.story?.paragraphs && window.aboutData.story.paragraphs.length > 0) {
            storyContent.innerHTML = window.aboutData.story.paragraphs
                .map(p => `<p>${getText(p)}</p>`).join('');
        } else {
            storyContent.innerHTML = HTMLGenerator.emptyStateMessage({
                icon: EMPTY_STATE_CONFIG.icon,
                message: 'No story available.',
                className: 'no-story-message'
            });
        }
    }
    const timelineContainer = document.getElementById('timeline-container');
    if (timelineContainer) {
        if (window.aboutData.timeline && window.aboutData.timeline.length > 0) {
            timelineContainer.innerHTML = window.aboutData.timeline.map(item => {
                const transformedItem = {
                    ...item,
                    title: getText(item.title),
                    description: getText(item.description)
                };
                return HTMLGenerator.unifiedCardTemplate(transformedItem);
            }).join('');
        } else {
            showEmptyState(timelineContainer, {
                type: 'timeline',
                icon: EMPTY_STATE_CONFIG.icon,
                message: EMPTY_STATE_CONFIG.message
            });
        }
    }
    
    const strengthsContainer = document.getElementById('strengths-container');
    if (strengthsContainer) {
        strengthsContainer.className = 'strengths-grid grid-2-cols gap-sm cards-equal-height card-icons-primary';
        if (window.aboutData.strengths && window.aboutData.strengths.length > 0) {
            strengthsContainer.innerHTML = window.aboutData.strengths.map(item => {
                const highlightsList = item.highlights ?
                    `<div class="strength-highlights">${item.highlights.map(h => `
                        <p class="strength-highlight">
                            <i class="fas fa-check" aria-hidden="true"></i>
                            <span>${getText(h)}</span>
                        </p>
                    `).join('')}</div>` : '';
                const customDescription = highlightsList;
                return HTMLGenerator.unifiedCardTemplate({
                    ...item,
                    title: getText(item.title),
                    description: customDescription
                }, {
                    cardClass: 'strength-card',
                    rawDescription: true
                });
            }).join('');
        } else {
            showEmptyState(strengthsContainer, {
                type: 'strengths',
                icon: EMPTY_STATE_CONFIG.icon,
                message: EMPTY_STATE_CONFIG.message
            });
        }
    }
    
    const interestsContainer = document.getElementById('interests-container');
    if (interestsContainer) {
        interestsContainer.className = 'interests-grid grid-3-cols gap-sm cards-equal-height card-icons-primary';
        if (window.aboutData.interests && window.aboutData.interests.length > 0) {
            interestsContainer.innerHTML = window.aboutData.interests.map(item => {
                const transformedItem = {
                    ...item,
                    title: getText(item.title),
                    description: getText(item.description)
                };
                return HTMLGenerator.unifiedCardTemplate(transformedItem);
            }).join('');
        } else {
            showEmptyState(interestsContainer, {
                type: 'interests',
                icon: EMPTY_STATE_CONFIG.icon,
                message: EMPTY_STATE_CONFIG.message
            });
        }
    }
    animateElements([
        { selector: '.about-section', delay: ANIMATION_DELAYS.SECTION_BASE },
        { selector: '.story-section', delay: ANIMATION_DELAYS.SECTION_STORY },
        { selector: '.strengths-section', delay: ANIMATION_DELAYS.SECTION_STRENGTHS },
        { selector: '.timeline-section', delay: ANIMATION_DELAYS.SECTION_TIMELINE },
        { selector: '.interests-section', delay: ANIMATION_DELAYS.SECTION_INTERESTS }
    ]);
}

async function initCV() {
    // Transform education data
    const educationData = sortItemsByPeriodStartDesc(window.cvData.education).map(item => ({
        ...item,
        institution: getText(item.institution),
        degree: getText(item.degree),
        description: getText(item.description)
    }));
    initContainer('education-container', educationData, HTMLGenerator.cvItem, {
        emptyState: { type: 'education', icon: EMPTY_STATE_CONFIG.icon, message: EMPTY_STATE_CONFIG.message }
    });

    // Transform experience data
    const experienceData = sortItemsByPeriodEndDesc(window.cvData.experience).map(item => ({
        ...item,
        company: getText(item.company),
        position: getText(item.position),
        description: getText(item.description)
    }));
    initContainer('experience-container', experienceData, HTMLGenerator.cvItem, {
        emptyState: { type: 'experience', icon: EMPTY_STATE_CONFIG.icon, message: EMPTY_STATE_CONFIG.message }
    });

    const awardsContainer = document.getElementById('awards-container');
    if (awardsContainer) {
        if (window.cvData.awards && Object.keys(window.cvData.awards).length > 0) {
            // Transform awards data
            const transformedAwards = {};
            sortYearKeysDesc(Object.keys(window.cvData.awards)).forEach(year => {
                transformedAwards[year] = sortItemsByDateDesc(window.cvData.awards[year]).map(award => ({
                    ...award,
                    title: getText(award.title),
                    organization: getText(award.organization),
                    description: getText(award.description)
                }));
            });
            awardsContainer.innerHTML = HTMLGenerator.awardsSection(transformedAwards);
        } else {
            showEmptyState(awardsContainer, {
                type: 'awards',
                icon: EMPTY_STATE_CONFIG.icon,
                message: EMPTY_STATE_CONFIG.message
            });
        }
    }

    // Transform certifications data
    const certificationsData = sortItemsByDateDesc(window.cvData.certifications).map(item => ({
        ...item,
        title: getText(item.title),
        organization: getText(item.organization)
    }));
    initContainer('certifications-container', certificationsData, HTMLGenerator.certificationItem, {
        emptyState: { type: 'certifications', icon: EMPTY_STATE_CONFIG.icon, message: EMPTY_STATE_CONFIG.message }
    });

    // Transform grants data
    const grantsData = sortItemsByDateDesc(window.cvData.grants).map(item => ({
        ...item,
        title: getText(item.title),
        organization: getText(item.organization),
        description: getText(item.description)
    }));
    initContainer('grants-container', grantsData, HTMLGenerator.grantItem, {
        emptyState: { type: 'grants', icon: EMPTY_STATE_CONFIG.icon, message: EMPTY_STATE_CONFIG.message }
    });

    // Render Technical Skills
    const skillsContainer = document.getElementById('skills-container');
    if (skillsContainer) {
        if (window.cvData.skills && window.cvData.skills.length > 0) {
            skillsContainer.innerHTML = HTMLGenerator.skillsSection(window.cvData.skills);
        } else {
            showEmptyState(skillsContainer, {
                type: 'skills',
                icon: EMPTY_STATE_CONFIG.icon,
                message: EMPTY_STATE_CONFIG.message
            });
        }
    }

    animateElements([
        { selector: '.cv-section', delay: ANIMATION_DELAYS.SECTION_BASE }
    ]);
    await initResumeButtons('cv');
}

function localizeProject(project) {
    return {
        ...project,
        liveUrl: localizedHref(project.liveUrl),
        name: getText(project.name),
        description: getText(project.description)
    };
}

async function initProjects() {
    generateFilterButtons();

    const transformedProjects = window.projectsData.map(localizeProject);

    initContainer('projects-container', transformedProjects, HTMLGenerator.projectCard, {
        containerClass: 'projects-grid grid-fixed gap-sm fade-in-up mb-section',
        emptyState: { type: 'projects', icon: EMPTY_STATE_CONFIG.icon, message: EMPTY_STATE_CONFIG.message }
    });

    initProjectFilters();

    animateElements([
        { selector: '.project-filters', delay: ANIMATION_DELAYS.SECTION_BASE },
        { selector: '.projects-grid', delay: ANIMATION_DELAYS.SECTION_BASE + 100 }
    ]);
}

function generateFilterButtons() {
    const filterContainer = document.querySelector('.project-filters');
    if (!filterContainer || !window.projectCategories) return;
    
    const allButton = '<button class="filter-btn active" data-category="all" aria-pressed="true">All</button>';
    const categoryButtons = window.projectCategories.map(category => 
        `<button class="filter-btn" data-category="${category}" aria-pressed="false">${category}</button>`
    ).join('');
    
    filterContainer.innerHTML = allButton + categoryButtons;
}

function initProjectFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const category = button.dataset.category;
            
            filterButtons.forEach(btn => {
                btn.classList.toggle('active', btn === button);
                btn.setAttribute('aria-pressed', String(btn === button));
            });
            
            renderFilteredProjects(category);
        });
    });
}

function renderFilteredProjects(category) {
    const projectsContainer = document.getElementById('projects-container');
    if (!projectsContainer || !window.projectsData) return;

    let filteredProjects;
    if (category === 'all') {
        filteredProjects = window.projectsData;
    } else {
        filteredProjects = window.projectsData.filter(project =>
            project.categories && project.categories.includes(category)
        );
    }

    if (filteredProjects.length > 0) {
        const transformedProjects = filteredProjects.map(localizeProject);
        projectsContainer.innerHTML = transformedProjects.map(project => HTMLGenerator.projectCard(project)).join('');
        projectsContainer.querySelectorAll('.project-card').forEach(card => {
            card.classList.add('fade-in-up');
        });
    } else {
        projectsContainer.innerHTML = HTMLGenerator.emptyStateMessage({
            icon: EMPTY_STATE_CONFIG.icon,
            message: EMPTY_STATE_CONFIG.message,
            className: 'no-projects-message fade-in-up'
        });
    }

    animateElements([
        { selector: '.project-card, .no-projects-message', delay: ANIMATION_DELAYS.SECTION_BASE }
    ]);
}

async function initLinks() {
    const linksContainer = document.getElementById('links-content');
    if (!linksContainer || !window.linksData) return;

    const sections = [];

    // Transform contact links
    const contactLinks = window.linksData.contact?.length > 0
        ? window.linksData.contact.map(link => ({
            ...link,
            title: getText(link.title)
        }))
        : [];
    sections.push(HTMLGenerator.linksSection('Website & Contact', 'fas fa-globe',
        contactLinks, { cardClass: 'link-card website-card', external: true }));

    // Transform social links
    const socialLinks = window.linksData.social?.length > 0
        ? window.linksData.social.map(link => ({
            ...link,
            title: getText(link.title)
        }))
        : [];
    sections.push(HTMLGenerator.linksSection('Social Media', 'fas fa-share-alt',
        socialLinks, { cardClass: 'link-card social-card', external: true }));

    // Transform portfolio links
    const portfolioLinks = window.linksData.portfolio?.length > 0
        ? window.linksData.portfolio.map(link => ({
            ...link,
            url: localizedHref(link.url),
            title: getText(link.title)
        }))
        : [];
    sections.push(HTMLGenerator.linksSection('Portfolio', 'fas fa-briefcase',
        portfolioLinks, { cardClass: 'link-card portfolio-card', external: false }));

    linksContainer.innerHTML = sections.join('');
    animateElements([
        { selector: '.links-section', delay: ANIMATION_DELAYS.LINKS_SECTION }
    ]);
}

function createLinksSection(title, icon, data, sectionId) {
    const hasData = data?.length > 0;
    return `
        <section class="links-section fade-in-up mb-section" id="${sectionId}-section">
            <h2 class="section-title">
                <i class="${icon}"></i>
                ${title}
            </h2>
            <div class="links-grid grid-auto-fit gap-sm">
                ${hasData ? data.map(link => HTMLGenerator.linkCard(link, { external: sectionId !== 'portfolio' })).join('') : ''}
            </div>
        </section>
    `;
}

function initContainer(containerId, data, generator, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (!data || (Array.isArray(data) && data.length === 0)) {
        if (options.emptyState) {
            showEmptyState(container, options.emptyState);
        }
        return;
    }
    
    if (Array.isArray(data)) {
        container.innerHTML = data.map(item => generator(item)).join('');
    } else {
        container.innerHTML = generator(data);
    }
    if (options.className || options.containerClass) {
        container.className = options.className || options.containerClass;
    }
    if (options.postProcess) {
        options.postProcess(container);
    }
}

function animateElements(animations) {
    animations.forEach(({ selector, delay }) => {
        setTimeout(() => {
            const elements = document.querySelectorAll(selector);
            elements.forEach((element, index) => {
                if (selector.includes('.cv-section') || selector.includes('.about-section') || selector.includes('.links-section')) {
                    setTimeout(() => element.classList.add('loaded'), index * 100);
                } else {
                    element.classList.add('loaded');
                }
            });
        }, delay);
    });
}


function showEmptyState(container, config) {
    const className = config.className || `no-${config.type || 'items'}-message`;
    if (container.querySelector(`.${className}`)) return;
    
    const messageElement = document.createElement('div');
    messageElement.innerHTML = HTMLGenerator.emptyStateMessage({
        icon: config.icon,
        message: config.message,
        description: config.description,
        className: className
    });
    
    container.appendChild(messageElement.firstElementChild);
}

function hideEmptyState(container, config) {
    const className = config.className || `no-${config.type || 'items'}-message`;
    const messageEl = container.querySelector(`.${className}`);
    if (messageEl) {
        messageEl.remove();
    }
}

async function initSummary() {
    const lang = getCurrentLang();

    // Populate header
    const header = document.getElementById('summary-header');
    if (header) {
        header.innerHTML = `
            <div class="summary-photo"><img src="${summaryData.intro.photo}" alt="${summaryData.intro.name}'s photo"></div>
            <div class="summary-intro">
                <h1>${summaryData.intro.name}</h1>
                <p><strong>${lang === 'ja' ? '年齢' : 'Age'}:</strong> ${summaryData.intro.age}</p>
                <p><strong>${lang === 'ja' ? '専門分野' : 'Specialization'}:</strong> ${getText(summaryData.intro.specialization)}</p>
            </div>
        `;
    }

    // Populate About Me (convert newlines to paragraphs)
    const aboutMeText = getText(summaryData.aboutMe);
    const aboutMeParagraphs = aboutMeText.split('\n\n').map(p => `<p>${p}</p>`).join('');
    const aboutMeElement = document.getElementById('about-me-text');
    if (aboutMeElement) {
        aboutMeElement.innerHTML = aboutMeParagraphs;
    }

    // Populate Education
    const educationList = document.getElementById('education-list');
    if (educationList) {
        educationList.innerHTML = sortItemsByPeriodStartDesc(summaryData.education).map(item => `
            <li>
                <strong>${item.period}:</strong>
                <span>${withNote(`${getText(item.institution)} - ${getText(item.degree)}`, getText(item.details))}</span>
            </li>
        `).join('');
    }

    // Populate Work Experience
    const experienceList = document.getElementById('experience-list');
    if (experienceList) {
        experienceList.innerHTML = sortItemsByPeriodEndDesc(summaryData.experience).map(item => `
            <li>
                <strong>${item.period}:</strong>
                <span>${withNote(`${getText(item.company)} - ${getText(item.role)}`, getText(item.description))}</span>
            </li>
        `).join('');
    }

    // Populate Top Achievements
    // New format: an array of { date, en, ja }, shown as one list, newest first.
    // Old format (an object keyed by year) still works and is shown grouped by year.
    const achievementsContainer = document.getElementById('achievements-container');
    if (achievementsContainer) {
        const achievements = summaryData.topAchievements;
        if (Array.isArray(achievements)) {
            achievementsContainer.innerHTML = `<ul class="summary-list">${sortItemsByDateDesc(achievements).map(item => `
                <li>
                    ${item.date ? `<strong>${item.date}:</strong>` : ''}
                    <span>${getText(item)}</span>
                </li>`).join('')}
            </ul>`;
        } else {
            const years = sortYearKeysDesc(Object.keys(achievements));
            achievementsContainer.innerHTML = years.map(year => `
                <div class="award-year-group">
                    <h3 class="award-year">${year}</h3>
                    <ul class="award-list">
                        ${achievements[year].map(award => {
                            const text = getText(award);
                            const parts = text.split(':');
                            if (parts.length > 1) {
                                return `<li><strong>${parts[0]}:</strong>${parts.slice(1).join(':')}</li>`;
                            }
                            return `<li>${text}</li>`;
                        }).join('')}
                    </ul>
                </div>
            `).join('');
        }
    }

    // Populate Technical Skills
    const skillsList = document.getElementById('skills-list');
    if (skillsList) {
        skillsList.innerHTML = summaryData.skills.map(skill => `
            <li>
                <strong>${getText(skill.category)}:</strong>
                <span>${skill.items.join(', ')}</span>
            </li>
        `).join('');
    }

    // Populate Links: a single link to the Links page when `linksPage` is set,
    // otherwise (older data) the full list of social links
    const socialLinksList = document.getElementById('social-links-list');
    if (socialLinksList) {
        if (summaryData.linksPage) {
            socialLinksList.innerHTML = `
                <li>
                    <i class="fas fa-link"></i>
                    <a href="${navHref('Links')}">${getText(summaryData.linksPage)}</a>
                </li>`;
        } else {
            socialLinksList.innerHTML = summaryData.socialLinks.map(link => `
                <li>
                    <i class="${link.icon}"></i>
                    <strong>${getText(link.title)}:</strong>
                    <a href="${link.url}" target="_blank">${link.username}</a>
                </li>
            `).join('');
        }
    }

    // Add CTA section
    const ctaSection = document.getElementById('summary-cta');
    if (ctaSection) {
        ctaSection.innerHTML = `
            <div class="card">
                <p><strong data-i18n-key="cta.title">${getText(summaryData.cta.title)}</strong></p>
                <p data-i18n-key="cta.description">${getText(summaryData.cta.description)}</p>
                <div class="btn-group">
                    <a href="${navHref('CV')}" class="btn btn-primary hover-lift">
                        <i class="fas fa-file-alt"></i> <span data-i18n-key="cta.cvButton">${getText(summaryData.cta.cvButton)}</span>
                    </a>
                    <a href="${navHref('Projects')}" class="btn btn-primary hover-lift">
                        <i class="fas fa-briefcase"></i> <span data-i18n-key="cta.projectsButton">${getText(summaryData.cta.projectsButton)}</span>
                    </a>
                </div>
            </div>
        `;
    }

    // Animate sections
    animateElements([
        { selector: '.summary-header', delay: 200 },
        { selector: '.summary-section', delay: 400 },
        { selector: '.summary-cta', delay: 600 }
    ]);
}


function getCurrentPageName() {
    const path = window.location.pathname;
    const fileName = path.split('/').pop();
    if (fileName === 'index.html' || fileName === '') return 'index';
    if (fileName === 'about.html') return 'about';
    if (fileName === 'summary.html') return 'summary';
    if (fileName === 'cv.html') return 'cv';
    if (fileName === 'projects.html') return 'projects';
    if (fileName === 'links.html') return 'links';
    return 'index';
}

function generateStars(level) {
    const maxStars = 5;
    let starsHTML = '';
    for (let i = 1; i <= maxStars; i++) {
        if (i <= level) {
            starsHTML += '<i class="fas fa-star"></i>';
        } else {
            starsHTML += '<i class="far fa-star"></i>';
        }
    }
    return starsHTML;
}

async function checkFileExists(url) {
    try {
        const response = await fetch(url, { method: 'HEAD' });
        // A host can serve the PDF while declining HEAD requests.
        return response.ok || response.status === 405 || response.status === 501;
    } catch (error) {
        return false;
    }
}

async function initResumeButtons(suffix = '') {
    const containerIdSuffix = suffix ? `-${suffix}` : '';
    const btnIdSuffix = suffix ? `-${suffix}` : '';

    const container = document.getElementById(`resume-buttons${containerIdSuffix}`);
    const btnJA = document.getElementById(`resume-btn-ja${btnIdSuffix}`);
    const btnEN = document.getElementById(`resume-btn-en${btnIdSuffix}`);

    if (!container || !window.commonData?.resumeButtons) return;

    const [jaExists, enExists] = await Promise.all([
        btnJA?.getAttribute('href') && checkFileExists(btnJA.href),
        btnEN?.getAttribute('href') && checkFileExists(btnEN.href)
    ]);

    let hasVisibleButton = false;

    if (jaExists && btnJA) {
        const jaConfig = window.commonData.resumeButtons.ja;
        btnJA.innerHTML = `<i class="${jaConfig.icon}"></i> ${jaConfig.text}`;
        btnJA.style.display = 'inline-flex';
        hasVisibleButton = true;
    }

    if (enExists && btnEN) {
        const enConfig = window.commonData.resumeButtons.en;
        btnEN.innerHTML = `<i class="${enConfig.icon}"></i> ${enConfig.text}`;
        btnEN.style.display = 'inline-flex';
        hasVisibleButton = true;
    }

    if (hasVisibleButton) {
        container.style.display = 'flex';
        // Trigger animation for fade-in-up (same timing as page-title)
        if (suffix) {
            setTimeout(() => {
                container.classList.add('loaded');
            }, ANIMATION_DELAYS.PAGE_TITLE);
        }
    }
}

document.addEventListener('DOMContentLoaded', initializePage);
