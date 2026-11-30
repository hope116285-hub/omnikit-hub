import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  throw new Error(`Missing build output at ${templatePath}. Run "vite build" first.`);
}

// Load TOOLS_CATALOG reliably from TypeScript source via Node --experimental-strip-types
const rawJson = execFileSync(
  process.execPath,
  [
    '--experimental-strip-types',
    '--input-type=module',
    '-e',
    "import { TOOLS_CATALOG } from './src/data/toolsCatalog.ts'; console.log(JSON.stringify(TOOLS_CATALOG));",
  ],
  { cwd: rootDir, encoding: 'utf8' }
);

const tools = JSON.parse(rawJson);
const origin = (process.env.SITE_ORIGIN || 'https://omnikit-hub.pages.dev').replace(/\/+$/, '');
const templateHtml = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function injectHeadAndNoscript(html, meta) {
  const canonicalTag = `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`;
  const descTag = `<meta name="description" content="${escapeHtml(meta.description)}" />`;
  const ogTags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`,
  ].join('\n    ');

  const jsonLdScript = meta.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd)}</script>`
    : '';

  let next = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  next = next.replace(/<meta\s+name="description"[^>]*>/i, '');
  next = next.replace('</head>', `    ${descTag}\n    ${canonicalTag}\n    ${ogTags}\n    ${jsonLdScript}\n  </head>`);
  if (meta.noscriptHtml) {
    next = next.replace('</body>', `  <noscript>${meta.noscriptHtml}</noscript>\n  </body>`);
  }
  return next;
}

// Enhance root dist/index.html with canonical + FAQ/Directory summary for bots
const rootNoscript = `<main><h1>OmniKit Hub - 18 Free Local Browser Tools & AI Calculators</h1><ul>${tools
  .map((t) => `<li><a href="/t/${t.slug}">${escapeHtml(t.nameEn)} / ${escapeHtml(t.nameZh)}</a>: ${escapeHtml(t.shortEn)}</li>`)
  .join('')}</ul></main>`;

fs.writeFileSync(
  templatePath,
  injectHeadAndNoscript(templateHtml, {
    title: 'OmniKit Hub — 18 Free Local Image, PDF, AI API Pricing & Dev Tools',
    description:
      '100% browser-local batch image compressor, WebP converter, SVG to PNG, PDF merger/splitter, 2026 LLM API pricing calculator, and developer utilities. Zero upload.',
    canonical: `${origin}/`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'OmniKit Hub',
      url: `${origin}/`,
      description: 'Free privacy-first browser utilities and AI cost calculators.',
    },
    noscriptHtml: rootNoscript,
  }),
  'utf8'
);

// Emit static HTML per /t/<slug>
for (const tool of tools) {
  const toolDir = path.join(distDir, 't', tool.slug);
  fs.mkdirSync(toolDir, { recursive: true });
  const canonical = `${origin}/t/${tool.slug}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${tool.nameEn} (${tool.nameZh})`,
      url: canonical,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: tool.seoDescription,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: tool.faqEn.q,
          acceptedAnswer: { '@type': 'Answer', text: tool.faqEn.a },
        },
        {
          '@type': 'Question',
          name: tool.faqZh.q,
          acceptedAnswer: { '@type': 'Answer', text: tool.faqZh.a },
        },
      ],
    },
  ];

  const noscriptHtml = `<article><h1>${escapeHtml(tool.nameEn)} — ${escapeHtml(tool.nameZh)}</h1><p>${escapeHtml(
    tool.seoDescription
  )}</p><h2>FAQ</h2><p><strong>${escapeHtml(tool.faqZh.q)}</strong> ${escapeHtml(
    tool.faqZh.a
  )}</p><p><strong>${escapeHtml(tool.faqEn.q)}</strong> ${escapeHtml(
    tool.faqEn.a
  )}</p><p>Sister Studio: <a href="https://snapcraftkit.com">SnapCraft Studio</a></p></article>`;

  const pageHtml = injectHeadAndNoscript(templateHtml, {
    title: tool.seoTitle,
    description: tool.seoDescription,
    canonical,
    jsonLd,
    noscriptHtml,
  });

  fs.writeFileSync(path.join(toolDir, 'index.html'), pageHtml, 'utf8');
}

// Emit sitemap.xml
const today = new Date().toISOString().slice(0, 10);
const urls = [
  { loc: `${origin}/`, priority: '1.0' },
  ...tools.map((t) => ({ loc: `${origin}/t/${t.slug}`, priority: t.hot ? '0.9' : '0.8' })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

// Emit robots.txt
fs.writeFileSync(
  path.join(distDir, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  'utf8'
);

// Emit llms.txt (for AI search engines / ChatGPT / Perplexity / Google AI)
const llmsTxt = [
  '# OmniKit Hub',
  '',
  '> 18 free, zero-upload browser-local utility tools & 2026 LLM API pricing calculators.',
  `> Ecosystem Sister Product: SnapCraft Studio + QuoteChase (https://snapcraftkit.com)`,
  '',
  '## Interactive Tool Routes',
  ...tools.map((t) => `- [${t.nameEn} / ${t.nameZh}](${origin}/t/${t.slug}): ${t.shortEn}`),
  '',
].join('\n');
fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');

// Emit Cloudflare Pages / Netlify SPA fallback (_redirects) & IndexNow verification key
fs.writeFileSync(path.join(distDir, '_redirects'), '/* /index.html 200\n', 'utf8');
fs.writeFileSync(path.join(distDir, 'a7c4e9b281d04f6ca39e5b12d84f019a.txt'), 'a7c4e9b281d04f6ca39e5b12d84f019a', 'utf8');

console.log(`[prerender-seo] Emitted ${tools.length} tool pages, sitemap.xml, robots.txt, llms.txt, _redirects, IndexNow key for ${origin}`);
