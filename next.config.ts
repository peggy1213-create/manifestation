import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Static export: `next build` writes plain HTML/CSS/JS to ./out, which
  // Cloudflare serves as Worker static assets. No server runtime, so there is
  // no D1, no R2 and no OAuth on this deploy — see CLAUDE.md, "MVP shape".
  output: 'export',
  // next/image has no optimiser without a server.
  images: { unoptimized: true },
  // Emit out/<route>/index.html so every route resolves as a directory.
  trailingSlash: true,
};

export default withNextIntl(nextConfig);
