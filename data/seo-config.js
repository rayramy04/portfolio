// ==========================================
// SEO CONFIGURATION
// ==========================================
// This file contains all customizable SEO settings.
// Edit this file to personalize your portfolio.

const seoConfig = {
    // Basic site information
    baseUrl: 'https://rayrepo.com/',
    // Public Web Analytics site ID. Omit this block to disable tracking.
    analytics: {
        repository: 'rayramy04/portfolio',
        origin: 'https://rayrepo.com',
        token: '42be850e7aad48349e95e42fcaf99682',
    },
    author: 'Ray',
    siteName: "Ray's Portfolio",
    // Optional footer link for tips. Replace with your own, or delete to hide it.
    supportLink: { url: 'https://buymeacoffee.com/rayrepo', label: '☕ Buy me a coffee' },

    // Page-specific SEO settings
    pages: {
        index: {
            ja: {
                title: 'Rayのポートフォリオ | マレーシア留学・AI・Web開発',
                metaDescription:
                    'マレーシアのモナッシュ大学に留学中のRayです。AI・Webサービスの個人開発、データサイエンスの研究、海外インターン、留学ブログの運営など、これまでの活動をまとめています。',
            },
            title: "Ray's Portfolio | Studying in Malaysia, AI & Web Development",
            metaDescription:
                "I'm Ray, a student at Monash University Malaysia. Explore my AI and web projects, data science research, international internships, and study abroad blog.",
            metaKeywords:
                'Ray, portfolio, computer science, data science, AI, machine learning, web development, Monash University Malaysia',
            ogImage: 'assets/og-image.jpg',
        },
        about: {
            ja: {
                title: '自己紹介 - Rayのポートフォリオ',
                metaDescription:
                    '日本の高校を卒業後、マレーシアのモナッシュ大学に進学したRayの自己紹介です。AI・データサイエンスを学ぶきっかけになった高校時代の研究や、強み、これまでの歩みを紹介しています。',
            },
            title: "About - Ray's Portfolio",
            metaDescription:
                "Get to know Ray, from high school in Japan to Monash University Malaysia. Discover how my high school research sparked my interest in AI and data science, along with my strengths and journey.",
            metaKeywords:
                'Ray, about, computer science, data science, Monash University Malaysia, AI research, international student',
            ogImage: 'assets/about-photo.jpg',
        },
        summary: {
            ja: {
                title: '概要 - Rayのポートフォリオ',
                metaDescription:
                    'Rayの学歴、職歴、主な実績、スキルを1ページにまとめました。モナッシュ大学マレーシア校でコンピュータサイエンスとデータサイエンスを専攻しています。',
            },
            title: "Summary - Ray's Portfolio",
            metaDescription:
                "A one-page overview of Ray's education, work experience, key achievements, and skills. Currently studying Computer Science and Data Science at Monash University Malaysia.",
            metaKeywords:
                'Ray, summary, overview, computer science, data science, AI, education, experience, awards',
            ogImage: 'assets/profile.jpg',
        },
        cv: {
            ja: {
                title: '経歴・スキル - Rayのポートフォリオ',
                metaDescription:
                    'Rayの学歴、職歴、受賞歴、資格、奨学金、技術スキルの一覧です。日本語と英語の履歴書（PDF）もダウンロードできます。',
            },
            title: "CV - Ray's Portfolio",
            metaDescription:
                "Explore Ray's education, work experience, awards, certifications, scholarships, and technical skills. Download my resume in English or Japanese.",
            metaKeywords:
                'Ray, CV, curriculum vitae, computer science, data science, scholarship, AI research, full-stack developer',
            ogImage: 'assets/profile.jpg',
        },
        projects: {
            ja: {
                title: 'プロジェクト - Rayのポートフォリオ',
                metaDescription:
                    'Rayが手がけたAIアプリ、Webサービス、学習サイト、留学ブログ、YouTubeチャンネルなどの一覧です。カテゴリー別に見られます。',
            },
            title: "Projects - Ray's Portfolio",
            metaDescription:
                "Browse Ray's projects by category, including AI applications, web services, educational websites, a study abroad blog, and a YouTube channel.",
            metaKeywords:
                'Ray, projects, AI, machine learning, web development, Python, JavaScript, full-stack development, data analysis',
            ogImage: 'assets/og-image.jpg',
        },
        privacy: {
            title: "Privacy Policy - Ray's Portfolio",
            metaDescription: "How this portfolio handles visits, external resources and email inquiries.",
            metaKeywords: 'privacy policy, Ray',
            ogImage: 'assets/profile.jpg',
            ja: {
                title: 'プライバシーポリシー | Ray',
                metaDescription: 'このサイトのアクセス解析、外部コンテンツ、お問い合わせに関する情報の取り扱いについて。',
            },
        },
        links: {
            title: "Links - Ray's Portfolio",
            metaDescription:
                "Connect with Ray - Find my GitHub projects, LinkedIn profile, social media, and contact information. Let's collaborate on innovative tech solutions and AI research.",
            metaKeywords:
                'Ray, contact, GitHub, LinkedIn, social media, collaboration, networking, tech professional',
            ogImage: 'assets/profile.jpg',
        },
    },

    // JSON-LD structured data configuration using schema.org markup
    structuredData: {
        person: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: 'Ray',
            // Texts can be a string or { en, ja }
            jobTitle: {
                en: 'Computer Science & Data Science Student',
                ja: 'コンピュータサイエンス・データサイエンス学生',
            },
            description: {
                en: 'Computer Science & Data Science student at Monash University Malaysia with expertise in AI, full-stack development, and research.',
                ja: 'モナッシュ大学マレーシア校 コンピュータサイエンス・データサイエンス専攻',
            },
            url: 'https://rayrepo.com/',
            image: 'https://rayrepo.com/assets/profile.jpg',
            sameAs: [
                'https://github.com/rayramy04',
                'https://x.com/rayramy04',
                'https://note.com/ll_0013py',
                'https://www.youtube.com/@ray_pianocover',
            ],
            affiliation: {
                '@type': 'Organization',
                name: 'Monash University Malaysia',
            },
            knowsAbout: [
                'Artificial Intelligence',
                'Machine Learning',
                'Full-stack Development',
                'Python Programming',
                'JavaScript',
                'Data Science',
            ],
            alumniOf: {
                '@type': 'Organization',
                name: 'Monash University Malaysia',
            },
        },
        website: {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: { en: "Ray's Portfolio", ja: 'Rayのポートフォリオ' },
            description: {
                en: "I'm Ray, a student at Monash University Malaysia. Explore my AI and web projects, data science research, international internships, and study abroad blog.",
                ja: 'マレーシアのモナッシュ大学に留学中のRayです。AI・Webサービスの個人開発、データサイエンスの研究、海外インターン、留学ブログの運営など、これまでの活動をまとめています。',
            },
            url: 'https://rayrepo.com/',
            author: {
                '@type': 'Person',
                name: 'Ray',
            },
        },
        // Page-specific structured data
        pages: {
            index: {
                '@context': 'https://schema.org',
                '@type': 'ProfilePage',
                mainEntity: {
                    '@type': 'Person',
                    name: 'Ray',
                },
            },
            about: {
                '@context': 'https://schema.org',
                '@type': 'AboutPage',
                mainEntity: {
                    '@type': 'Person',
                    name: 'Ray',
                },
            },
            summary: {
                '@context': 'https://schema.org',
                '@type': 'ProfilePage',
                mainEntity: {
                    '@type': 'Person',
                    name: 'Ray',
                },
            },
            projects: {
                '@context': 'https://schema.org',
                '@type': 'CollectionPage',
                name: { en: "Ray's Projects", ja: 'プロジェクト - Rayのポートフォリオ' },
                description: {
                    en: "Browse Ray's projects by category, including AI applications, web services, educational websites, a study abroad blog, and a YouTube channel.",
                    ja: 'Rayが手がけたAIアプリ、Webサービス、学習サイト、留学ブログ、YouTubeチャンネルなどの一覧です。カテゴリー別に見られます。',
                },
            },
            cv: {
                '@context': 'https://schema.org',
                '@type': 'ProfilePage',
                mainEntity: {
                    '@type': 'Person',
                    name: 'Ray',
                },
            },
            links: {
                '@context': 'https://schema.org',
                '@type': 'ContactPage',
                mainEntity: {
                    '@type': 'Person',
                    name: 'Ray',
                },
            },
        },
    },
};

// Export for Node.js (generate-pages.js)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = seoConfig;
}

// Export for browser (pages-unified.js)
if (typeof window !== 'undefined') {
    window.seoConfig = seoConfig.structuredData;
}
