import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    web: 'src/web/index.ts',
    native: 'src/native/index.ts',
    core: 'src/core/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: true,
  treeshake: true,
  external: [
    'react',
    'react-native',
    'three',
    'three/examples/jsm/loaders/GLTFLoader.js',
    'expo-gl',
    'expo-asset',
    'expo-file-system',
  ],
  target: 'es2022',
});
