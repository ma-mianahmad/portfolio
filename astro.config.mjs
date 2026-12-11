import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';

const base = '/portfolio';

function checkDestination(node, context) {
  const url = node.url.trim();
  const scheme = new URL(url, 'https://portfolio.invalid').protocol;
  const allowed = node.type === 'image' ? ['https:', 'http:'] : ['https:', 'http:', 'mailto:'];
  if (!allowed.includes(scheme) || /^[\\/]{2}/.test(url)) {
    throw new Error(`Unsupported destination in ${context.fileURL?.pathname}: ${url}`);
  }
  if (node.type === 'image' && !node.alt?.trim()) {
    throw new Error(`Add image alt text in ${context.fileURL?.pathname}`);
  }
  if (url.startsWith('/media/')) context.setField(node, 'url', base + url);
}

export default defineConfig({
  site: 'https://ma-mianahmad.github.io',
  base,
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({
      mdastPlugins: [{
        html(_node, context) {
          throw new Error(`Use Markdown instead of raw HTML in ${context.fileURL?.pathname}`);
        },
        link: checkDestination,
        image: checkDestination,
        definition: checkDestination,
        imageReference(node, context) {
          if (!node.alt?.trim()) throw new Error(`Add image alt text in ${context.fileURL?.pathname}`);
        },
      }],
    }),
  },
});
