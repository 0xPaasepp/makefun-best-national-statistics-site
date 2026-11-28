// NationStat entrypoint (Node 22, standard library only).
//
// The site itself is plain static files under app/ — index.html, one
// stylesheet and a few small modules, with its figures in app/data.js —
// and the screenshots in screenshots/ show it running. Nothing it runs,
// styles or shows loads over the network.
//
// This program hands the site in: it copies app/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there,
// the summary the judge reads (screenshots, first-load files and bytes,
// and the site's source), using the vendored make.fun library. The grader
// runs this program; outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the site while you work on it with `node serve.ts`, then open
// http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function countEntries(dir) {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) {
      const sub = countEntries(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (info.isFile()) {
      files += 1;
      bytes += info.size;
    }
  }
  return { files, bytes };
}

function main() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, "app"), join(out, "app"), { recursive: true });
  const appCount = countEntries(join(out, "app"));
  mkdirSync(join(out, "screenshots"), { recursive: true });
  if (existsSync(join(here, "screenshots"))) {
    cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
  }
  const shotCount = readdirSync(join(out, "screenshots")).filter((name) =>
    statSync(join(out, "screenshots", name)).isFile(),
  ).length;

  // The scorer's own caps: app/ holds at most 993 files and directories
  // and 16 MiB, screenshots/ at most 4 files of 256 KiB each, and the
  // dossier text is capped at 160 KiB. buildDossier enforces them and
  // refuses an entry that breaks one, so a bad tree fails loudly here.
  writeFileSync(
    join(out, "dossier.json"),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      app_max_files: 993,
      app_max_bytes: 16777216,
    }),
  );
  console.log(
    `NationStat handed in: app/ ${appCount.files} files (${appCount.bytes} bytes), ` +
    `${shotCount} screenshots, dossier.json written to ${out}`,
  );
}

main();
