import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { stallModels } from "@/components/stall3d/models";

// Export ordinary static files alongside the original GLBs, including on Pages.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(stallModels).map((url) => ({ file: url.slice(url.lastIndexOf("/") + 1) }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const glb = await readFile(`public/models/${file.slice(0, -3)}`);
  return new Response(new Uint8Array(gzipSync(glb, { level: 9 })));
}
