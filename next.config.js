/** @type {import('next').NextConfig} */
const nextConfig = {
  // better-sqlite3 is a native addon; Next must keep it external instead of
  // trying to bundle it, especially for `next build` / `next start`.
  serverExternalPackages: ['better-sqlite3'],
};

module.exports = nextConfig;
