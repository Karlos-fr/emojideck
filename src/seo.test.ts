/* @vitest-environment jsdom */

import { beforeEach, describe, expect, it } from 'vitest';
import { resolvePathLocale } from './i18n/language';
import { updateSeoMetadata } from './seo';

describe('localized SEO metadata', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="description" />
      <meta property="og:title" />
      <meta property="og:description" />
      <meta property="og:url" />
      <meta property="og:locale" />
      <meta name="twitter:title" />
      <meta name="twitter:description" />
      <link rel="canonical" />
      <script id="structured-data" type="application/ld+json"></script>
    `;
  });

  it('recognizes locale routes beneath the GitHub Pages base path', () => {
    expect(resolvePathLocale('/emojideck/de/')).toBe('de');
    expect(resolvePathLocale('/emojideck/')).toBeNull();
    expect(resolvePathLocale('/emojideck/unknown/')).toBeNull();
  });

  it('updates localized metadata and structured data', async () => {
    await updateSeoMetadata('es');

    expect(document.documentElement.lang).toBe('es');
    expect(document.title).toContain('Busca');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
      'emojis favoritos',
    );
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://example.com/emojideck/es/',
    );
    expect(JSON.parse(document.querySelector('#structured-data')?.textContent ?? '{}')).toMatchObject({
      '@type': 'WebApplication',
      inLanguage: 'es',
    });
  });
});
