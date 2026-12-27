import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const webDir = join(projectRoot, "www");

await rm(webDir, { recursive: true, force: true });
await mkdir(webDir, { recursive: true });
await cp(join(projectRoot, "customer"), webDir, { recursive: true });
await cp(join(projectRoot, "owner"), join(webDir, "owner"), {
  recursive: true
});

console.log("Prepared customer and owner portals in www/.");
