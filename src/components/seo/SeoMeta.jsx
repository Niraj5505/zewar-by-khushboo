import { useEffect } from 'react';

const SITE_URL = 'https://www.zewarbykhusboo.shop';
const DEFAULT_IMAGE = `${SITE_URL}/images/maharani-rajlakshmi-emerald-darbar.jpg`;

function upsertMeta(attrName, attrValue, content) {
  if (typeof document === 'undefined' || !content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (typeof document === 'undefined' || !href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function toAbsoluteUrl(urlOrPath) {
  if (!urlOrPath) return DEFAULT_IMAGE;
  if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
    return urlOrPath;
  }
  return `${SITE_URL}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
}

export const SeoMeta = ({
  title,
  description,
  path = '/',
  image,
  type = 'website',
  noIndex = false,
  schema = null,
}) => {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const fullTitle = title
      ? title.includes('Zewar')
        ? title
        : `${title} | Zewar by Khushboo`
      : 'Zewar by Khushboo | Timeless Handcrafted Indian Jewellery';

    const metaDescription =
      description ||
      'Discover handcrafted Indian heritage jewellery by Zewar by Khushboo. Shop royal kundan necklace sets, pearl chokers, meenakari heirlooms, and statement earrings.';

    const canonicalUrl = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
    const absoluteImage = toAbsoluteUrl(image);

    document.title = fullTitle;
    upsertMeta('name', 'description', metaDescription);
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', metaDescription);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', absoluteImage);

    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', metaDescription);
    upsertMeta('name', 'twitter:image', absoluteImage);

    const existingScript = document.getElementById('zewar-page-schema');
    if (schema) {
      const script = existingScript || document.createElement('script');
      script.id = 'zewar-page-schema';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(schema);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, path, image, type, noIndex, schema]);

  return null;
};
