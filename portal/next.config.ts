import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@libsql/client"],
  outputFileTracingIncludes: {
    "/api/founding-log": ["./content/**/*"],
  },
};

export default nextConfig;
