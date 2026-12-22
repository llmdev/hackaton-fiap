//@ts-check

/** @type {import('next').NextConfig} */
const nextConfig = {
  // See: https://nextjs.org/docs/app/api-reference/config/next-config-js
  experimental: {
    serverActions: {
      // Fotos de até 2 MB (ADR-0018) mais a sobra do multipart. O core recusa o que passar de 2 MB.
      bodySizeLimit: '3mb',
    },
  },
};

module.exports = nextConfig;
