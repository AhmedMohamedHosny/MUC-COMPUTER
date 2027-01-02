/**
 * MUC-COMPUTER Production Build & Deploy Pipeline (esbuild Minify + Mangle + Strip Console + Addon Bundling)
 * - Keeps your VS Code source files (js/, assets/, index.html, sw.js) 100% clean & editable!
 * - Builds obfuscated/minified production bundle into %TEMP%\muc-portal-dist and deploys to Cloudflare Pages.
 * Usage: node build-deploy.js
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execSync } = require("child_process");

const ROOT = __dirname;
const DIST = path.join(os.tmpdir(), "muc-portal-dist");

// Secondary add-on scripts safely bundled into 1 compact minified file (js/addons.min.js) inside dist/ ONLY
const ADDON_SCRIPTS = [
  "./js/csai-console-shield.js",
  "./js/csai-doctor-ui-polish.js",
  "./js/csai-doctor-workspace.js",
  "./js/csai-export-guard.js",
  "./js/csai-portal-experience.js",
  "./js/csai-ta-delegation-ui.js"
];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function loadEsbuild() {
  try { return require("esbuild"); } catch {}
  try { return require(path.join(ROOT, "api", "node_modules", "esbuild")); } catch {}
  console.log("Installing esbuild in ./api (one-time fast setup)...");
  execSync("npm install --no-save esbuild", { cwd: path.join(ROOT, "api"), stdio: "inherit" });
  return require(path.join(ROOT, "api", "node_modules", "esbuild"));
}

async function main() {
  const esbuild = loadEsbuild();
  if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // 1) Copy root files (excluding repo-only files) + assets, js, functions
  for (const ent of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!ent.isFile()) continue;
    if ([".gitignore", "README.md", "build-deploy.js"].includes(ent.name) || /^(upgrade_|fix_)/i.test(ent.name)) continue;
    fs.copyFileSync(path.join(ROOT, ent.name), path.join(DIST, ent.name));
  }
  for (const dir of ["assets", "js", "functions"]) {
    if (fs.existsSync(path.join(ROOT, dir))) copyDir(path.join(ROOT, dir), path.join(DIST, dir));
  }


  // 1.5 Secret Admin URL Hardening inside dist/: rename admin.html -> muc-ops-9x4k.html & bounce /admin(.html) to /
  const distAdminOld = path.join(DIST, "admin.html");
  const distAdminSecret = path.join(DIST, "muc-ops-9x4k.html");
  if (fs.existsSync(distAdminOld)) {
    fs.renameSync(distAdminOld, distAdminSecret);
    fs.writeFileSync(path.join(DIST, "_redirects"), "/admin / 302\n/admin.html / 302\n/admin/* / 302\n", "utf8");
    console.log("OK: Hardened Admin URL -> /muc-ops-9x4k.html (and redirected /admin.html -> /)");
  }

  // 2) Bundle secondary add-ons into dist/js/addons.min.js (Minify + Mangle + Strip Console)
  const existingAddons = ADDON_SCRIPTS.filter((rel) => fs.existsSync(path.join(DIST, rel)));
  if (existingAddons.length > 0) {
    const entrySrc = existingAddons.map((rel) => `import "${rel}";`).join("\n");
    const entryFile = path.join(DIST, "_addons_entry.js");
    fs.writeFileSync(entryFile, entrySrc, "utf8");
    await esbuild.build({
      entryPoints: [entryFile],
      bundle: true,
      minify: true,
      legalComments: "none",
      drop: ["console", "debugger"],
      target: ["es2020"],
      outfile: path.join(DIST, "js", "addons.min.js")
    });
    fs.unlinkSync(entryFile);

    // Remove individual bundled add-on source files from dist/js so Sources stays ultra-clean
    for (const rel of existingAddons) {
      const p = path.join(DIST, rel);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }

    // Rewrite index.html inside dist/ to load ./js/addons.min.js instead of the 4 separate add-ons
    for (const targetHtml of ["index.html", "muc-ops-9x4k.html"]) {
      const targetPath = path.join(DIST, targetHtml);
      if (!fs.existsSync(targetPath)) continue;
      let html = fs.readFileSync(targetPath, "utf8");
    for (const rel of existingAddons) {
      const name = path.basename(rel).replace(".", "\\.");
      html = html.replace(new RegExp(`\\s*<script[^>]+src=["']\\.?\\/?(?:js\\/)?${name}[^"']*["'][^>]*><\\/script>`, "gi"), "");
    }
    const BUILD_STAMP = Date.now().toString(36);
    html = html.replace("</body>", `<script defer src="./js/addons.min.js?v=${BUILD_STAMP}"></script>\n</body>`);
    html = html.replace(/\.\/assets\/css\/style\.css(?:\?v=[^"']+)?/g, `./assets/css/style.css?v=${BUILD_STAMP}`);
    html = html.replace(/\.\/js\/script\.js(?:\?v=[^"']+)?/g, `./js/script.js?v=${BUILD_STAMP}`);
    fs.writeFileSync(targetPath, html, "utf8");
    }

    // Rewrite sw.js inside dist/ so offline cache matches dist/js/addons.min.js (100% offline safe!)
    let sw = fs.readFileSync(path.join(DIST, "sw.js"), "utf8");
    for (const rel of existingAddons) {
      const name = path.basename(rel).replace(".", "\\.");
      sw = sw.replace(new RegExp(`\\s*["']\\.?\\/?(?:js\\/)?${name}["'],?`, "gi"), "");
    }
    sw = sw.replace('"./js/csai-doctor-lms.js",', '"./js/csai-doctor-lms.js",\n    "./js/addons.min.js",');
    fs.writeFileSync(path.join(DIST, "sw.js"), sw, "utf8");
    console.log(`OK: Bundled ${existingAddons.length} secondary add-ons -> dist/js/addons.min.js`);
  }

  // 3) Minify + Mangle + Strip Console on ALL remaining JS files in dist/js/ & dist/sw.js
  const jsFiles = fs.readdirSync(path.join(DIST, "js"))
    .filter((f) => f.endsWith(".js") && f !== "addons.min.js")
    .map((f) => path.join(DIST, "js", f));
  jsFiles.push(path.join(DIST, "sw.js"));

  for (const jf of jsFiles) {
    const src = fs.readFileSync(jf, "utf8");
    const out = await esbuild.transform(src, {
      loader: "js",
      minify: true,
      legalComments: "none",
      drop: ["console", "debugger"],
      target: ["es2020"]
    });
    fs.writeFileSync(jf, out.code, "utf8");
  }

  // 4) Minify CSS in dist/assets/css/
  const cssDir = path.join(DIST, "assets", "css");
  if (fs.existsSync(cssDir)) {
    for (const cf of fs.readdirSync(cssDir).filter((f) => f.endsWith(".css"))) {
      const full = path.join(cssDir, cf);
      const out = await esbuild.transform(fs.readFileSync(full, "utf8"), { loader: "css", minify: true, legalComments: "none" });
      fs.writeFileSync(full, out.code, "utf8");
    }
  }

  console.log(`OK: Minified & stripped console from ${jsFiles.length} JS files + CSS in dist/`);
  console.log("Deploying dist/ to Cloudflare Pages (muc-csai-portal)...");
  execSync(`node "${path.join(ROOT, "api", "node_modules", "wrangler", "bin", "wrangler.js")}" pages deploy "${DIST}" --project-name=muc-csai-portal --branch=main`, {
    cwd: ROOT,
    stdio: "inherit"
  });
}

main().catch((e) => { console.error("BUILD FAILED:", e); process.exit(1); });
