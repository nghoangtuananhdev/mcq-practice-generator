import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const projectRoot = resolve(appRoot, "..");
await build({
  absWorkingDir: appRoot,
  entryPoints: ["src/main.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  outfile: "dist/assets/app.js",
  minify: true,
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});
await mkdir(resolve(appRoot, "dist/assets"), { recursive: true });
await writeFile(
  resolve(appRoot, "dist/assets/theme.js"),
  await readFile(resolve(appRoot, "src/theme.js")),
);
const template = await readFile(
  resolve(appRoot, "index.template.html"),
  "utf8",
);
// The original file URL is deliberately preserved: no redirect, iframe, or origin change.
for (const [destination, assets] of [
  [resolve(projectRoot, "index.html"), "./app/dist/assets"],
  [resolve(appRoot, "index.html"), "./dist/assets"],
  [resolve(appRoot, "dist/index.html"), "./assets"],
]) {
  await writeFile(destination, template.replaceAll("{{ASSETS}}", assets));
}
console.log(
  "Built offline app and preserved the original index.html entry point.",
);
