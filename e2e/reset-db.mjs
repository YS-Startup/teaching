import fs from "node:fs";

// Runs before the app starts, so every end-to-end run begins with the same seeded school.
fs.mkdirSync(".tmp", { recursive: true });
for (const suffix of ["", "-wal", "-shm"]) {
  fs.rmSync(`.tmp/e2e.db${suffix}`, { force: true });
}
