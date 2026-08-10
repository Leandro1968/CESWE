/** @type {import('next').NextConfig} */
const nextConfig = {
  // @react-pdf/renderer ships ESM-only builds that webpack must be allowed to interop with.
  experimental: {
    esmExternals: "loose",
  },
};

export default nextConfig;
