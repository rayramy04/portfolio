// Site-wide shared data configuration
window.commonData = {
    // Language settings
    lang: {
        current: 'en', // Default language: 'en' or 'ja'
        available: ['en', 'ja'],
    },
    // UI text for language switcher
    ui: {
        langSwitch: {
            en: { flag: '🇺🇸', label: 'EN' },
            ja: { flag: '🇯🇵', label: 'JP' },
        },
    },
    // Basic profile info displayed in headers/footers
    profile: {
        name: 'Ray',
        email: 'hello@rayrepo.com',
        title: {
            en: 'Computer Science & Data Science Student',
            ja: 'コンピュータサイエンス・データサイエンス学生',
        },
        photo: 'assets/profile.jpg', // Path to profile image
    },
    // Social media links displayed in footer and links page
    socialLinks: [
        {
            name: 'github', // Internal identifier (used for CSS classes)
            url: 'https://github.com/rayramy04',
            username: '@rayramy04', // Display username/handle
            title: {
                en: 'GitHub',
                ja: 'GitHub',
            },
            icon: 'fab fa-github', // FontAwesome icon class
        },
        {
            name: 'twitter',
            url: 'https://x.com/rayramy04',
            username: '@rayramy04',
            title: {
                en: 'X (Twitter)',
                ja: 'X (Twitter)',
            },
            icon: 'fab fa-twitter',
        },
        {
            name: 'note',
            url: 'https://note.com/ll_0013py',
            username: '@ll_0013py',
            title: {
                en: 'note',
                ja: 'note',
            },
            icon: 'fas fa-pen-nib',
        },
        {
            name: 'youtube',
            url: 'https://www.youtube.com/@ray_pianocover',
            username: '@ray_pianocover',
            title: {
                en: 'YouTube',
                ja: 'YouTube',
            },
            icon: 'fab fa-youtube',
        },
    ],
    // Internal portfolio navigation links
    portfolioLinks: [
        {
            name: 'Portfolio',
            url: 'index.html', // Relative URL to homepage
            title: {
                en: 'Portfolio',
                ja: 'ポートフォリオ',
            },
            icon: 'fas fa-home',
        },
    ],
    // Keep ids stable when renaming or reordering menu items.
    navigation: [
        {
            id: 'home',
            name: 'Home', // Display text in navigation
            href: 'index.html', // Page file path
            icon: 'fas fa-home', // FontAwesome icon for mobile/visual nav
        },
        {
            id: 'summary',
            name: 'Summary',
            href: 'summary.html',
            icon: 'fas fa-file-alt',
        },
        {
            id: 'about',
            name: 'About',
            href: 'about.html',
            icon: 'fas fa-user',
        },
        {
            id: 'cv',
            name: 'CV',
            href: 'cv.html',
            icon: 'fas fa-file-alt',
        },
        {
            id: 'projects',
            name: 'Projects',
            href: 'projects.html',
            icon: 'fas fa-briefcase',
        },
        {
            id: 'links',
            name: 'Links',
            href: 'https://links.rayrepo.com/',
            icon: 'fas fa-link',
        },
    ],
    // Resume download button labels
    resumeButtons: {
        ja: {
            text: 'レジュメをダウンロード (日本語)',
            icon: 'fas fa-file-download',
        },
        en: {
            text: 'Download Resume (English)',
            icon: 'fas fa-file-download',
        },
    },
};
