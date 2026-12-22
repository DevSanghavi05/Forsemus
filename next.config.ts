import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* PGlite ships its own WebAssembly Postgres; load it from node_modules rather than bundling it. */
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
