export function preloadImageWithRetry(src, maxRetries = 3) {
  if (typeof window === 'undefined' || !src) return Promise.resolve();

  return new Promise((resolve) => {
    let attempt = 0;
    const load = () => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(true);
      img.onerror = () => {
        if (attempt < maxRetries) {
          attempt += 1;
          setTimeout(load, 800 * attempt);
        } else {
          resolve(false);
        }
      };
      img.src = src;
    };
    load();
  });
}
