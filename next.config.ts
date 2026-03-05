import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';

const nextConfig: NextConfig = {
  output: "export",
  basePath: isGitHubPages ? "/Self-Web" : "",
  assetPrefix: isGitHubPages ? "/Self-Web/" : "",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
