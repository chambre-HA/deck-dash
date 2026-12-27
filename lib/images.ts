// Picture loading: a sensible size first, then the original, then our own proxy.

const WIKIMEDIA_ORIGINAL = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^/]+)\/(\w)\/(\w\w)\/([^/?]+)$/;

/** Wikimedia only serves some thumbnail widths; 500 and 960 are two of them. */
export function imageSources(url: string, width: 500 | 960): string[] {
  const match = WIKIMEDIA_ORIGINAL.exec(url);
  const sources = [url, `/api/image-proxy?url=${encodeURIComponent(url)}`];
  if (match) {
    const [, base, a, ab, name] = match;
    const suffix = /\.svg$/i.test(name) ? '.png' : '';
    sources.unshift(`${base}/thumb/${a}/${ab}/${name}/${width}px-${name}${suffix}`);
  }
  return sources;
}

export interface LoadedImage {
  src: string;
  /** width / height */
  ratio: number;
}

const ATTEMPT_TIMEOUT_MS = 8000;
const loaded = new Map<string, Promise<LoadedImage | null>>();

function attempt(src: string): Promise<LoadedImage | null> {
  return new Promise(resolve => {
    const img = new window.Image();
    const timer = setTimeout(() => done(null), ATTEMPT_TIMEOUT_MS);
    function done(result: LoadedImage | null) {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      resolve(result);
    }
    img.onload = () => done({ src, ratio: img.naturalWidth / img.naturalHeight || 1 });
    img.onerror = () => done(null);
    img.src = src;
  });
}

/** Resolves to null when the picture can't be loaded from anywhere. */
export function loadImage(url: string): Promise<LoadedImage | null> {
  let pending = loaded.get(url);
  if (!pending) {
    pending = (async () => {
      for (const src of imageSources(url, 960)) {
        const result = await attempt(src);
        if (result) return result;
      }
      loaded.delete(url); // let a later round try again
      return null;
    })();
    loaded.set(url, pending);
  }
  return pending;
}
