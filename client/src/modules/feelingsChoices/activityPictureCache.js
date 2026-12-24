import bank from './activityBank.json';

const CACHE_NAME = 'communicare-feelings-pictures-v1';
const pictures = new Map();
const pending = new Map();

export function getPreparedPicture(path) {
  return pictures.get(path) || null;
}

export async function preparePicture(path) {
  if (!path) return null;

  if (pictures.has(path)) {
    return pictures.get(path);
  }

  if (pending.has(path)) {
    return pending.get(path);
  }

  const task = (async () => {
    const url = new URL(path, window.location.origin).href;

    let cache;
    let response;

    try {
      cache = await caches.open(CACHE_NAME);
      response = await cache.match(url);
    } catch {
      // Continue if browser cache is unavailable
    }

    if (!response && navigator.onLine) {
      response = await fetch(url);

      if (!response.ok) return null;

      if (cache) {
        try {
          await cache.put(url, response.clone());
        } catch {
          // Picture can still be used in memory
        }
      }
    }

    if (!response) return null;

    const blob = await response.blob();

    if (!blob.type.startsWith('image/')) {
      return null;
    }

    const pictureUrl = URL.createObjectURL(blob);

    pictures.set(path, pictureUrl);

    return pictureUrl;

  })()
    .catch(() => null)
    .finally(() => pending.delete(path));

  pending.set(path, task);

  return task;
}

export async function preloadActivityPictures() {
  const assets = Object.values(bank.symbols);

  const results = await Promise.all(
    assets.map(asset => preparePicture(asset.image))
  );

  console.log(
    `Picture cache ready: ${results.filter(Boolean).length}/${assets.length}`
  );
}