import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const distPath = resolve(root, 'dist');
const seoContent = JSON.parse(
  await readFile(resolve(root, 'src/i18n/seo.json'), 'utf8'),
);
const defaultOrigin = 'https://example.com';
const origin = normalizeOrigin(process.env.VITE_SITE_ORIGIN || defaultOrigin);
const sourceHtml = (await readFile(resolve(distPath, 'index.html'), 'utf8')).replaceAll(
  defaultOrigin,
  origin,
);
const basePath = '/emojideck/';
const ogLocales = {
  fr: 'fr_FR',
  en: 'en_US',
  de: 'de_DE',
  it: 'it_IT',
  es: 'es_ES',
  pt: 'pt_PT',
};

for (const [locale, content] of Object.entries(seoContent)) {
  const canonicalUrl = `${origin}${basePath}${locale === 'fr' ? '' : `${locale}/`}`;
  let html = sourceHtml
    .replace(/<html lang="[^"]+">/, `<html lang="${locale}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(content.title)}</title>`);

  html = replaceTaggedAttribute(html, 'description', 'content', content.description);
  html = replaceTaggedAttribute(html, 'canonical', 'href', canonicalUrl);
  html = replaceTaggedAttribute(html, 'og-title', 'content', content.title);
  html = replaceTaggedAttribute(html, 'og-description', 'content', content.description);
  html = replaceTaggedAttribute(html, 'og-url', 'content', canonicalUrl);
  html = replaceTaggedAttribute(html, 'og-locale', 'content', ogLocales[locale]);
  html = replaceTaggedAttribute(html, 'twitter-title', 'content', content.title);
  html = replaceTaggedAttribute(html, 'twitter-description', 'content', content.description);
  html = replaceTaggedText(html, 'heading', content.heading);
  html = replaceTaggedText(html, 'fallback', content.fallback);
  html = replaceTaggedText(html, 'noscript', content.noscript);
  html = html.replace(
    /(<script id="structured-data" type="application\/ld\+json">).*?(<\/script>)/,
    `$1${JSON.stringify(createStructuredData(locale, content.description, canonicalUrl))}$2`,
  );

  if (locale !== 'fr') {
    html = html.replace(/(href|src)="\.\//g, '$1="../');
    const localePath = resolve(distPath, locale);
    await mkdir(localePath, { recursive: true });
    await writeFile(resolve(localePath, 'index.html'), html);
  } else {
    await writeFile(resolve(distPath, 'index.html'), html);
  }
}

for (const filename of ['robots.txt', 'sitemap.xml']) {
  const path = resolve(distPath, filename);
  const content = await readFile(path, 'utf8');
  await writeFile(path, content.replaceAll(defaultOrigin, origin));
}

function replaceTaggedAttribute(html, tag, attribute, value) {
  const pattern = new RegExp(`(<[^>]+data-seo="${tag}"[^>]*\\s${attribute}=")[^"]*(")`);
  return html.replace(pattern, `$1${escapeHtml(value)}$2`);
}

function replaceTaggedText(html, tag, value) {
  const pattern = new RegExp(`(<[^>]+data-seo-text="${tag}"[^>]*>)[^<]*(<\\/[^>]+>)`);
  return html.replace(pattern, `$1${escapeHtml(value)}$2`);
}

function createStructuredData(locale, description, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'EmojiDeck',
    url,
    description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    inLanguage: locale,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
  };
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function normalizeOrigin(origin) {
  const normalized = origin.trim().replace(/\/+$/, '');
  const url = new URL(normalized);
  if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/') {
    throw new Error('VITE_SITE_ORIGIN must contain only an HTTP(S) origin, without a path.');
  }
  return normalized;
}
