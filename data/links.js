// Links page data configuration
window.linksData = {
    contact: [
        {
            title: {
                en: "Ray's Global Life Notes (Blog)",
                ja: 'Rayの海外生活ノート（ブログ）',
            },
            url: 'https://ray-globallife.com',
            icon: 'fas fa-home',
        },
        ...(window.commonData.profile.email?.trim() ? [{
            title: {
                en: window.commonData.profile.email,
                ja: window.commonData.profile.email,
            },
            url: 'mailto:' + window.commonData.profile.email,
            icon: 'fas fa-paper-plane',
        }] : []),
    ],
    social: [
        {
            title: {
                en: 'GitHub',
                ja: 'GitHub',
            },
            url: 'https://github.com/rayramy04',
            icon: 'fab fa-github',
            username: '@rayramy04',
        },
        {
            title: {
                en: 'X (Twitter)',
                ja: 'X (Twitter)',
            },
            url: 'https://x.com/rayramy04',
            icon: 'fab fa-twitter',
            username: '@rayramy04',
        },
        {
            title: {
                en: 'YouTube',
                ja: 'YouTube',
            },
            url: 'https://youtube.com/@ray_pianocover',
            icon: 'fab fa-youtube',
            username: '@ray_pianocover',
        },
        {
            title: {
                en: 'note',
                ja: 'note',
            },
            url: 'https://note.com/ll_0013py',
            icon: 'fas fa-file-alt',
            username: '@ll_0013py',
        },
    ],
    portfolio: [
        {
            title: {
                en: 'Portfolio',
                ja: 'ポートフォリオ',
            },
            url: 'index.html',
            icon: 'fas fa-home',
            rightIcon: 'fas fa-arrow-right',
        },
    ],
};
