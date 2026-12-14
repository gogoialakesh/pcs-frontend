/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Plain HTML/JS/CSS in out/, served by Caddy on the VPS (deploy/Caddyfile).
  // There is no Node server for the frontend: pages call the API from the browser,
  // and pages for one record take it from the query string (/courses/view?id=…).
  output: 'export',
  // Never expose these to the browser — use NEXT_PUBLIC_ prefix only for public values
  env: {},
  // A static export has no image-optimisation server
  images: { unoptimized: true },
  // Security headers (X-Frame-Options, Permissions-Policy for LiveKit, …) are sent
  // by Caddy — see deploy/Caddyfile. Next's headers() does not apply to a static export.
};

module.exports = nextConfig;
