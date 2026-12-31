// Створює /uk/, /ru/, /en/ з готовим текстом для пошукових систем, sitemap.xml і robots.txt.
// Запускати після кожної зміни index.html:  node tools/build.js   (потрібен playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), B = 'https://bispalov.github.io/', LANGS = ['uk', 'ru', 'en'];
const APPS = ['SeeSay', 'Govorim', 'MyVoice', 'SpeechRehab', 'SeeColor', 'MyDay'];
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
(async () => {
  const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), b = await chromium.launch();
  const one = (h, re, to) => { if (!re.test(h)) throw Error('not found: ' + re); return h.replace(re, () => to) };
  for (const l of LANGS) {
    const p = await (await b.newContext({ locale: l })).newPage();
    await p.goto('file://' + path.join(root, 'index.html'));
    const d = await p.evaluate(() => ({ title: document.title, nav: nav.innerHTML, main: main.innerHTML, foot: foot.innerHTML,
      apps: [...document.querySelectorAll('.app')].map(s => [s.querySelector('h2').textContent, s.querySelector('.who').textContent]) }));
    const desc = src.match(new RegExp(`\\n${l}: \\{[\\s\\S]*?\\n  desc: '([^']*)'`))[1];
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: d.title, itemListElement: d.apps.map(([name, description], i) => ({ '@type': 'ListItem', position: i + 1,
      item: { '@type': 'SoftwareApplication', name, description, url: `${B}${APPS[i]}/`, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Android, Web', inLanguage: LANGS, isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } })) };
    let h = src;
    h = one(h, /<html lang="uk">/, `<html lang="${l}" data-page="${l}">`);
    h = one(h, /<title>.*?<\/title>/, `<title>${esc(d.title)}</title>`);
    h = one(h, /<meta name="description" content=".*?">/, `<meta name="description" content="${esc(desc)}">`);
    h = one(h, /<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${esc(d.title)}">`);
    h = one(h, /<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${esc(desc)}">`);
    h = one(h, /<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${B}${l}/">`);
    h = one(h, /<!--seo-->.*?<!--\/seo-->/, `<link rel="canonical" href="${B}${l}/">\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
    h = h.replace(/href="img\//g, 'href="../img/');
    h = one(h, /<nav id="nav"><\/nav>/, `<nav id="nav">${d.nav}</nav>`);
    h = one(h, /<main id="main"><\/main>/, `<main id="main">${d.main.replace(/src="img\//g, 'src="../img/')}</main>`);
    h = one(h, /(<div class="in" id="foot">)<\/div>/, `<div class="in" id="foot">${d.foot}</div>`);
    h = one(h, /<noscript>[\s\S]*?<\/noscript>\n/, '');
    fs.mkdirSync(path.join(root, l), { recursive: true }); fs.writeFileSync(path.join(root, l, 'index.html'), h);
  }
  await b.close();
  const urls = ['', ...LANGS.map(l => l + '/'), 'uk/afaziya/', 'ru/afaziya/', 'en/aphasia/', ...APPS.map(a => a + '/')];
  fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${B}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${B}sitemap.xml\n`);
})();
