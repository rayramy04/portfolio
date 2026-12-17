# Portfolio maintenance

- Keep the study-abroad blog achievements of 900+ articles and 20,000+ monthly page views in both languages unless the owner explicitly requests a change.
- Edit the source files and run `node generate-pages.js` and `node --test tests/*.test.js` before publishing.
- Production uses GitHub Pages at https://rayrepo.com/ with Cloudflare DNS. Keep the Pages and Search Console verification TXT records and the Email Routing records intact.
- The Web Analytics configuration in data/seo-config.js is specific to rayrepo.com. Replace or omit it when forking.
