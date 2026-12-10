/** @type {import('next').NextConfig} */
// Static export (./out), deployed to Cloudflare Workers by .github/workflows/deploy.yml.
// Custom domain is set on the Worker — no basePath needed.
const nextConfig = {
  output: "export",
  agentRules: false,
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  turbopack: {
    root: __dirname,
  },
};

module.exports = nextConfig;
