import type { AssetResolver, ModelSource } from '../core/types.js';

interface ExpoAssetModule {
  Asset: {
    fromModule: (moduleId: number) => {
      uri: string;
      localUri: string | null;
      downloadAsync: () => Promise<unknown>;
    };
  };
}

interface ExpoFileSystemModule {
  readAsStringAsync: (
    uri: string,
    options: { encoding: 'base64' }
  ) => Promise<string>;
}

function decodeBase64ToArrayBuffer(base64: string): ArrayBuffer {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/=+$/, '');
  const byteLength = Math.floor((clean.length * 3) / 4);
  const bytes = new Uint8Array(byteLength);

  let byteIndex = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = chars.indexOf(clean[i] ?? 'A');
    const b = chars.indexOf(clean[i + 1] ?? 'A');
    const c = chars.indexOf(clean[i + 2] ?? 'A');
    const d = chars.indexOf(clean[i + 3] ?? 'A');

    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    if (byteIndex < byteLength) {
      bytes[byteIndex++] = (triple >> 16) & 0xff;
    }
    if (byteIndex < byteLength) {
      bytes[byteIndex++] = (triple >> 8) & 0xff;
    }
    if (byteIndex < byteLength) {
      bytes[byteIndex++] = triple & 0xff;
    }
  }

  return bytes.buffer;
}

async function readUriAsArrayBuffer(uri: string): Promise<ArrayBuffer> {
  try {
    const response = await fetch(uri);
    if (response.ok) {
      return await response.arrayBuffer();
    }
  } catch {
    // Fall back to expo-file-system for local file:// URIs on older RN engines.
  }

  if (uri.startsWith('file://')) {
    try {
      const fs = require('expo-file-system') as ExpoFileSystemModule;
      const base64 = await fs.readAsStringAsync(uri, { encoding: 'base64' });
      return decodeBase64ToArrayBuffer(base64);
    } catch {
      // Throw unified error below.
    }
  }

  throw new Error(`easy-threejs: Failed to load native model URI "${uri}".`);
}

/** Creates a React Native `AssetResolver` supporting `require()`, URLs, file URIs, and ArrayBuffers. */
export function createNativeAssetResolver(): AssetResolver {
  return {
    async resolveModelData(source: ModelSource) {
      if (source instanceof ArrayBuffer) {
        return { buffer: source };
      }

      if (typeof source === 'number') {
        let assetModule: ExpoAssetModule;
        try {
          assetModule = require('expo-asset') as ExpoAssetModule;
        } catch {
          throw new Error(
            'easy-threejs: Loading bundled require() models in React Native requires "expo-asset". Run: pnpm add expo-asset'
          );
        }

        const asset = assetModule.Asset.fromModule(source);
        await asset.downloadAsync();
        const uri = asset.localUri ?? asset.uri;
        const buffer = await readUriAsArrayBuffer(uri);
        return { buffer, url: uri };
      }

      const uri =
        typeof source === 'string'
          ? source
          : typeof source === 'object' && source !== null && 'uri' in source
            ? source.uri
            : null;

      if (!uri) {
        throw new Error('easy-threejs: Unsupported model source on React Native.');
      }

      const buffer = await readUriAsArrayBuffer(uri);
      return { buffer, url: uri };
    },
  };
}
