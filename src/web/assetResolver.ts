import type { AssetResolver, ModelSource } from '../core/types.js';

function extractUrl(source: ModelSource): string | null {
  if (typeof source === 'string') {
    return source;
  }
  if (typeof source === 'object' && source !== null && 'uri' in source) {
    return source.uri;
  }
  return null;
}

/** Creates a browser `AssetResolver` using `fetch` for URLs and direct `ArrayBuffer`s. */
export function createWebAssetResolver(): AssetResolver {
  return {
    async resolveModelData(source: ModelSource) {
      if (source instanceof ArrayBuffer) {
        return { buffer: source };
      }

      if (typeof source === 'number') {
        throw new Error(
          'easy-threejs: Numeric asset IDs from require() are only supported in React Native. Pass a URL string or ArrayBuffer on Web.'
        );
      }

      const url = extractUrl(source);
      if (!url) {
        throw new Error('easy-threejs: Unsupported model source on Web.');
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(
          `easy-threejs: Failed to fetch model "${url}" (HTTP ${response.status}).`
        );
      }

      const buffer = await response.arrayBuffer();
      return { buffer, url };
    },
  };
}
