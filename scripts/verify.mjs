import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const root = process.cwd();
const errors = [];

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const srcFiles = walk(path.join(root, "src")).filter((f) => /\.(ts|tsx|css|mjs|js)$/.test(f));

// 1. Single source of truth for NEXT_PUBLIC_BASE_PATH
const basePathUsers = [];
for (const file of srcFiles) {
  const text = fs.readFileSync(file, "utf8");
  if (text.includes("NEXT_PUBLIC_BASE_PATH")) {
    basePathUsers.push(path.relative(root, file));
  }
}
if (basePathUsers.length !== 1 || basePathUsers[0] !== "src/lib/asset.ts") {
  errors.push(`NEXT_PUBLIC_BASE_PATH must only appear in src/lib/asset.ts; found in: ${basePathUsers.join(", ") || "(none)"}`);
}

// 2. Single source of truth for contact email literal
const emailUsers = [];
for (const file of srcFiles) {
  const text = fs.readFileSync(file, "utf8");
  if (text.includes("wyc1186164839@gmail.com")) {
    emailUsers.push(path.relative(root, file));
  }
}
if (emailUsers.length !== 1 || emailUsers[0] !== "src/content/contact.ts") {
  errors.push(`Email literal must only appear in src/content/contact.ts; found in: ${emailUsers.join(", ") || "(none)"}`);
}

// 3. Removed motion directory & packages stay gone
if (fs.existsSync(path.join(root, "src/components/motion"))) {
  errors.push("src/components/motion directory must not exist");
}
const bannedPackages = ["framer-motion", "lenis", "react-intl"];
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
for (const dep of bannedPackages) {
  if (pkg.dependencies?.[dep] || pkg.devDependencies?.[dep]) {
    errors.push(`Banned dependency still in package.json: ${dep}`);
  }
  for (const file of srcFiles) {
    const text = fs.readFileSync(file, "utf8");
    const re = new RegExp(`["']${dep}(?:/|["'])`);
    if (re.test(text)) {
      errors.push(`Banned import "${dep}" in ${path.relative(root, file)}`);
    }
  }
}

// 4. Every /images/..., /models/..., and /audio/... asset referenced in src/ exists in public/
for (const file of srcFiles) {
  const text = fs.readFileSync(file, "utf8");
  const matches = text.matchAll(/["'`](\/(?:images|models|audio)\/[A-Za-z0-9._/-]+)["'`]/g);
  for (const m of matches) {
    const assetRel = m[1].slice(1).replace(/\.glb\.gz$/, ".glb");
    if (!fs.existsSync(path.join(root, "public", assetRel))) {
      errors.push(`Missing asset public/${assetRel} referenced in ${path.relative(root, file)}`);
    }
  }
  const imgHelperMatches = text.matchAll(/\bimg\(\s*["']([A-Za-z0-9._-]+)["']\s*\)/g);
  for (const m of imgHelperMatches) {
    if (!fs.existsSync(path.join(root, "public/images", m[1]))) {
      errors.push(`Missing asset public/images/${m[1]} referenced via img() in ${path.relative(root, file)}`);
    }
  }
}

// 5. Every source path listed in CLAUDE.md's "Where things are decided" exists
const claudePath = path.join(root, "CLAUDE.md");
if (!fs.existsSync(claudePath)) {
  errors.push("CLAUDE.md is missing");
} else {
  const claudeText = fs.readFileSync(claudePath, "utf8");
  const tableSection = claudeText.split("## Where things are decided")[1]?.split("\n## ")[0] ?? "";
  const docPaths = [...tableSection.matchAll(/`(src\/[^`]+)`/g)].map((m) => m[1]);
  if (docPaths.length === 0) {
    errors.push("CLAUDE.md 'Where things are decided' table must list src/ paths");
  }
  for (const rel of docPaths) {
    if (!fs.existsSync(path.join(root, rel))) {
      errors.push(`CLAUDE.md references missing file: ${rel}`);
    }
  }
}

// 6. Exported out/ checks when out/ is present
const outDir = path.join(root, "out");
if (fs.existsSync(outDir)) {
  const home = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
  for (const file of ["octopus-chef.glb", "takoyaki-balls.glb"]) {
    const original = fs.readFileSync(path.join(root, "public/models", file));
    const compressed = fs.readFileSync(path.join(outDir, "models", file + ".gz"));
    if (!gunzipSync(compressed).equals(original) || compressed.length >= original.length) {
      errors.push(`Expected a smaller, lossless gzip export for ${file}`);
    }
    if (!home.includes(`/models/${file}.gz"`)) errors.push(`Missing compressed homepage model: ${file}`);
  }
  const resumeText = fs.readFileSync(path.join(root, "src/content/resume.ts"), "utf8");
  const slugs = [...resumeText.matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]);
  const expectedHtml = [
    "index.html",
    "resume.html",
    "story.html",
    ...slugs.map((s) => path.join("p", `${s}.html`)),
  ];
  for (const rel of expectedHtml) {
    if (!fs.existsSync(path.join(outDir, rel))) {
      errors.push(`Missing exported page out/${rel}`);
    }
  }
  // The gacha easter-egg game is a copied static page: it must load nothing from outside the site.
  const gacha = path.join(outDir, "play/gacha.html");
  if (!fs.existsSync(gacha)) {
    errors.push("Missing exported page out/play/gacha.html (run scripts/sync-gacha.sh)");
  } else if (/<script[^>]+src="https?:|"https?:\/\/[^"]+\.(js|mjs)"/.test(fs.readFileSync(gacha, "utf8"))) {
    errors.push("out/play/gacha.html loads a script from an external URL");
  }
  const htmlFiles = walk(outDir).filter((f) => f.endsWith(".html"));
  for (const html of htmlFiles) {
    const body = fs.readFileSync(html, "utf8");
    if (body.includes("fonts.googleapis.com") || body.includes("fonts.gstatic.com")) {
      errors.push(`External Google Fonts link found in ${path.relative(root, html)}`);
    }
  }
}

if (errors.length > 0) {
  console.error("VERIFY FAILED:\n" + errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}

console.log("VERIFY PASSED: single sources of truth, clean dependencies, assets, CLAUDE.md map, and export checks OK.");
