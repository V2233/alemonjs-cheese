import { build } from 'esbuild';
import { extname, resolve } from 'node:path';
import postcss from 'lvyjs-plugin-postcss';
import { defineConfig } from 'lvyjs';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  plugins: [
    {
      name: 'cheese-source',
      enforce: 'pre',
      resolveId(source) {
        if (source.startsWith('cheese:')) return source;
      },
      async load(id) {
        if (!id.startsWith('cheese:')) return null;
        const file = resolve(this.cwd, id.slice('cheese:'.length));
        this.addWatchFile(file);
        const ext = extname(file);
        const result = await build({
          entryPoints: [file],
          platform: 'node',
          target: 'node22',
          loader: { [ext]: ext === '.png' ? 'binary' : 'text' },
          format: 'esm',
          write: false,
        });
        return result.outputFiles[0].text;
      },
    },
    postcss(),
  ],
  alias: { entries: [{ find: '@src', replacement: fileURLToPath(new URL('./src', import.meta.url)) }] },
  build: { input: 'src', dir: 'lib' },
});
