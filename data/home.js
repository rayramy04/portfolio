// Home page data configuration
window.homeData = {
    hero: {
        name: 'Ray',
        subtitle: {
            en: 'Studying Computer Science and Data Science at Monash University Malaysia 🇲🇾',
            ja: 'マレーシアのモナッシュ大学でコンピュータサイエンス・データサイエンスを学んでいます 🇲🇾',
        },
        description: {
            en: 'I am passionate about Data Science, AI & Machine Learning, and Web Development. Currently studying at Monash University Malaysia, I focus on research and writing while gaining international experience.',
            ja: 'データサイエンス、AI・機械学習、Web開発に情熱を注いでいます。マレーシアのモナッシュ大学で学びながら、研究・執筆活動を通じて国際的な経験を積んでいます。',
        },
        photo: 'assets/profile.jpg',
        keywords: [
            'Data Science',
            'AI & ML',
            'Web Development',
            'Research & Writing',
            'International Experience',
            'Acoustic Engineering',
            'Music',
        ],
        cta: {
            summary: {
                en: 'View Summary',
                ja: '概要を見る',
            },
            projects: {
                en: 'View Projects',
                ja: 'プロジェクトを見る',
            },
            contact: window.commonData.profile.email?.trim() ? {
                en: 'Contact / Work Inquiries',
                ja: 'お問い合わせ・お仕事のご相談',
                url: 'mailto:' + window.commonData.profile.email,
            } : null,
        },
    },
};
