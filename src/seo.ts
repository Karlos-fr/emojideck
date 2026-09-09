import seoContent from './i18n/seo.json';
import { resolvePathLocale, type LocaleCode } from './i18n/language';

const defaultSiteOrigin = 'https://example.com';
const siteOrigin = normalizeOrigin(import.meta.env.VITE_SITE_ORIGIN || defaultSiteOrigin);
const siteBasePath = '/emojideck/';

export async function updateSeoMetadata(locale: LocaleCode, updateUrl = false): Promise<void> {
  const content = seoContent[locale];
  const canonicalUrl = getCanonicalUrl(locale);
  document.documentElement.lang = locale;
  document.title = content.title;
  setMetaContent('meta[name="description"]', content.description);
  setMetaContent('meta[property="og:title"]', content.title);
  setMetaContent('meta[property="og:description"]', content.description);
  setMetaContent('meta[property="og:url"]', canonicalUrl);
  setMetaContent('meta[property="og:locale"]', getOpenGraphLocale(locale));
  setMetaContent('meta[name="twitter:title"]', content.title);
  setMetaContent('meta[name="twitter:description"]', content.description);
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', canonicalUrl);

  const structuredData = document.querySelector<HTMLScriptElement>('#structured-data');
  if (structuredData) {
    structuredData.textContent = JSON.stringify(
      createStructuredData(locale, content.description),
    );
  }

  if (updateUrl) {
    try {
      const nextPath = getLocalePath(window.location.pathname, locale);
      window.history.replaceState(null, '', `${nextPath}${window.location.search}${window.location.hash}`);
    } catch {
      // Metadata remains correct if browser history is unavailable.
    }
  }
}

function setMetaContent(selector: string, content: string): void {
  document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content);
}

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function getCanonicalUrl(locale: LocaleCode): string {
  return `${siteOrigin}${siteBasePath}${locale === 'fr' ? '' : `${locale}/`}`;
}

function getLocalePath(pathname: string, locale: LocaleCode): string {
  const currentLocale = resolvePathLocale(pathname);
  const basePath = currentLocale
    ? pathname.slice(0, -`${currentLocale}/`.length)
    : pathname.endsWith('/')
      ? pathname
      : `${pathname}/`;
  return `${basePath}${locale === 'fr' ? '' : `${locale}/`}`;
}

function getOpenGraphLocale(locale: LocaleCode): string {
  return {
    fr: 'fr_FR',
    en: 'en_US',
    de: 'de_DE',
    it: 'it_IT',
    es: 'es_ES',
    pt: 'pt_PT',
  }[locale];
}

function createStructuredData(locale: LocaleCode, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'EmojiDeck',
    url: getCanonicalUrl(locale),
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
