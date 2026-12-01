/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Our source lives in src/ and we build only the Next app at the repo root.
  // The legacy static prototype under /todo is intentionally excluded.
};

export default nextConfig;
