import { cpSync, existsSync } from "node:fs";

// The standalone server in .next/standalone does not include the static
// assets. Copy them beside it so `npm start` and the Docker image work.
const root = ".next/standalone";
if (!existsSync(root)) {
  console.error("No standalone build found. Run `npm run build` first.");
  process.exit(1);
}
cpSync(".next/static", `${root}/.next/static`, { recursive: true });
if (existsSync("public")) {
  cpSync("public", `${root}/public`, { recursive: true });
}
