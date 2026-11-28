import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function resolveConfiguredOrigin(): string | null {
  const candidates = [process.env.VITE_SITE_URL, process.env.APP_URL];
  for (const raw of candidates) {
    if (!raw || raw === 'MY_APP_URL') continue;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin + parsed.pathname.replace(/\/+$/, '');
      }
    } catch {
      // Ignore invalid URL strings
    }
  }
  return null;
}

export default defineConfig(() => {
  const configuredOrigin = resolveConfiguredOrigin();

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Resolves configured production origin (VITE_SITE_URL / APP_URL) into
      // index.html canonical & social URLs, plus dist/sitemap.xml & dist/robots.txt.
      {
        name: 'archon-seo-url-resolver',
        transformIndexHtml: {
          order: 'post',
          handler(html: string): string {
            if (!configuredOrigin) return html;
            return html
              .replace(
                '<meta name="color-scheme" content="dark" />',
                `<meta name="color-scheme" content="dark" />\n    <link rel="canonical" href="${configuredOrigin}/" />`
              )
              .replace(
                '<meta property="og:type" content="website" />',
                `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${configuredOrigin}/" />`
              )
              .replaceAll(
                'content="/assets/aistudio/6E5BF753-E4D6-4AC4-8BE7-C0DB48FCD31A_1b312303.jpeg"',
                `content="${configuredOrigin}/assets/aistudio/6E5BF753-E4D6-4AC4-8BE7-C0DB48FCD31A_1b312303.jpeg"`
              );
          },
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const sitemapPath = path.resolve(distDir, 'sitemap.xml');
          const robotsPath = path.resolve(distDir, 'robots.txt');

          if (fs.existsSync(sitemapPath)) {
            const rawSitemap = fs.readFileSync(sitemapPath, 'utf-8');
            const resolvedSitemap = configuredOrigin
              ? rawSitemap.replaceAll('__ARCHON_SITE_ORIGIN__', configuredOrigin)
              : rawSitemap.replaceAll('__ARCHON_SITE_ORIGIN__/', '/');
            fs.writeFileSync(sitemapPath, resolvedSitemap, 'utf-8');
          }

          if (configuredOrigin && fs.existsSync(robotsPath)) {
            const rawRobots = fs.readFileSync(robotsPath, 'utf-8');
            const resolvedRobots = rawRobots.replace(
              'Sitemap: /sitemap.xml',
              `Sitemap: ${configuredOrigin}/sitemap.xml`
            );
            fs.writeFileSync(robotsPath, resolvedRobots, 'utf-8');
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-motion',
                test: /node_modules[\\/](gsap|lenis)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
