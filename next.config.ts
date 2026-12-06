import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';

const nextConfig: NextConfig = {
  output: "export",
  basePath: isGitHubPages ? "/Self-Web" : "",
  assetPrefix: isGitHubPages ? "/Self-Web/" : "",
  // Plain <img> tags don't get basePath added, so expose it for image paths.
  env: { NEXT_PUBLIC_BASE_PATH: isGitHubPages ? "/Self-Web" : "" },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
