// Small helpers to resolve fallback images from the local assets folder.
export function getCategoryFallbackImage(slug?: string): string {
  const map: Record<string, string> = {
    'mens-clothing': "assets/images/category/men's-clothing/jeans.jpg",
    "men's-clothing": "assets/images/category/men's-clothing/jeans.jpg",
    'womens-clothing': "assets/images/category/women's-clothing/womensclothing.jpg",
    "women's-clothing": "assets/images/category/women's-clothing/womensclothing.jpg",
    'accessories': 'assets/images/category/accessories/accessories.jpg',
    'shoes': 'assets/images/category/shoes/shoes.jpg',
    'sportswear': 'assets/images/category/sportswear/sportswear.jpg'
  };

  if (!slug) return map['accessories'];

  const key = slug.toLowerCase();
  return map[key] || map['accessories'];
}

export function isValidImagePath(path?: string): boolean {
  if (!path) return false;
  return (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('//') ||
    // Do NOT treat leading slash as a same-origin absolute path here because images
    // served from the backend (e.g. '/storage/...') should be resolved against
    // `environment.apiUrl` instead of the frontend origin.
    // path.startsWith('/') ||
    path.startsWith('assets/')
  );
}

import { environment } from '../../../environments/environment';

// Ensure returned URL is usable by <img src="...">. If the backend sends a relative storage path
// like "storage/products/..." we prefix it with the backend `apiUrl` so images load correctly in the browser.
export function normalizeImageUrl(path?: string): string | null {
  if (!path) return null;
  const p = path.trim();
  // If it's already a proper absolute URL, try to return the last absolute URL segment
  // in case the input accidentally contains a duplicated URL (e.g. "http://.../storage/http://.../storage/...").
  if (/^https?:\/\//i.test(p)) {
    const lastHttp = p.lastIndexOf('http');
    if (lastHttp > 0) return p.substring(lastHttp);
    return p;
  }

  // Protocol-relative URLs are OK ("//host/...") — keep them.
  if (/^\/\//.test(p)) return p;

  // Assets folder paths are frontend-local; return as-is.
  if (p.startsWith('assets/')) return p;

  // If the path already contains the backend API base anywhere, extract from the last occurrence
  // of the API URL or 'http' and return that tail (this prevents double-prefixing).
  const api = environment.apiUrl.replace(/\/$/, '');
  if (p.indexOf(api) !== -1) {
    const idx = p.lastIndexOf(api);
    return p.substring(idx);
  }

  // If the path contains an embedded absolute URL (e.g. came in as '...http://...'),
  // return substring from the last 'http' occurrence.
  const httpPos = p.lastIndexOf('http');
  if (httpPos !== -1) {
    return p.substring(httpPos);
  }

  // For any other non-absolute path, attempt to map common backend storage shapes to the public storage URL.
  // Examples we handle:
  // - 'storage/products/abc.jpg' -> http://api/storage/products/abc.jpg
  // - 'products/abc.jpg' -> http://api/storage/products/abc.jpg
  // - 'abc.jpg' -> http://api/storage/abc.jpg
  let normalized = p.replace(/^\/+/, '');

  // If path doesn't already include 'storage/', and looks like a bare filename or common backend folder,
  // prefix with 'storage/'. This covers cases where backend returns 'products/filename.jpg' or just 'filename.jpg'.
  if (!/^storage\//i.test(normalized)) {
    if (/^(products\/|uploads\/|images\/)/i.test(normalized) || /^[^\/]+\.[a-z]{2,5}(\?.*)?$/i.test(normalized)) {
      normalized = `storage/${normalized}`;
    }
  }

  return `${api}/${normalized.replace(/^\/+/, '')}`;
}
