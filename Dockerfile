# BrightPath production image for linux/amd64 and linux/arm64.
# Requires `output: "standalone"` in next.config.ts.
#
#   docker build -t brightpath .
#   docker run --rm -p 3000:3000 -e SESSION_SECRET="$(openssl rand -hex 32)" brightpath
#
# The database is created in /app/data on first use. In production the fictional
# demo school is NOT loaded unless DEMO_MODE=1, so the container starts empty.
# Add -e DEMO_MODE=1 to load it. To keep the database across container
# restarts, mount a volume there: -v brightpath-data:/app/data

# Node 24 is required (the app uses the built-in node:sqlite). The tag is pinned
# to its multi-architecture manifest digest, so both linux/amd64 and linux/arm64
# resolve, and a rebuild of the same commit starts from the same base image.
# To move to a newer patch release, change the tag and the digest together.
ARG NODE_IMAGE=node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

# The application is built on the machine that builds the image ($BUILDPLATFORM),
# not on the architecture the image is for: npm ci and next build run once and
# natively, and the linux/amd64 and linux/arm64 images copy the same output.
# Nothing in this Dockerfile runs under emulation.
#
# $BUILDPLATFORM is the machine running the build, so on an arm64 development
# machine `docker build --platform linux/amd64` would build an amd64 image from
# an arm64 build. Use plain `docker build` there; the check below fails such a
# build instead of shipping it.
FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS builder
WORKDIR /app
# The build must not create a database file that could be traced into the image.
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_PATH=:memory:
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# The one step that differs between architectures. It starts from the builder,
# so it runs on the build machine, and it checks that what will go into the
# image belongs to the architecture the image is for.
#
# The exception to "the output is plain JavaScript" is next's optional
# dependency sharp, which puts the build machine's binaries in
# .next/standalone. An arm64 image would get x86-64 files it cannot load: it
# would answer /_next/image with the original bytes, unoptimized, with no error
# and no log line, while the amd64 image optimizes them. Nothing in this app
# uses next/image, so those files are removed from the arm64 image. If image
# optimization is ever needed on arm64, build that architecture under emulation
# again (drop the --platform from the builder) so that npm installs sharp for it.
FROM builder AS checked
# TARGETARCH is a predefined BuildKit argument; this ARG line is what makes it
# visible to the step below. The image has no `file` or `readelf`, so the ELF
# header is read with node.
ARG TARGETARCH
RUN <<'EOF'
set -eu
mkdir -p /app/data
node -e '
const fs = require("fs");
const path = require("path");

// The architecture this image is for, as BuildKit passes it to the stage.
const target = process.env.TARGETARCH || "";
// e_machine values from the ELF header (a 2-byte field at offset 18).
const machines = { "386": 0x03, amd64: 0x3e, arm: 0x28, arm64: 0xb7, ppc64le: 0x15, riscv64: 0xf3, s390x: 0x16 };
const machine = machines[target];
if (machine === undefined) {
  console.error("brightpath: TARGETARCH is " + JSON.stringify(target) + ", which is not a known architecture; refusing to build an image whose architecture cannot be checked.");
  process.exit(1);
}

const standalone = "/app/.next/standalone";
if (target !== "amd64") {
  for (const name of ["sharp-linux-x64", "sharp-libvips-linux-x64"]) {
    fs.rmSync(standalone + "/node_modules/@img/" + name, { recursive: true, force: true });
  }
}

// Exactly what the final image copies, and nothing else.
const wrong = [];
let scanned = 0;
const pending = [standalone, "/app/.next/static"];
while (pending.length > 0) {
  const dir = pending.pop();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      pending.push(file);
    } else if (entry.isFile()) {
      scanned += 1;
      const fd = fs.openSync(file, "r");
      const head = Buffer.alloc(20);
      const read = fs.readSync(fd, head, 0, head.length, 0);
      fs.closeSync(fd);
      if (read === head.length && head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46) {
        const value = head[5] === 2 ? head.readUInt16BE(18) : head.readUInt16LE(18);
        if (value !== machine) {
          wrong.push(file + " (e_machine 0x" + value.toString(16) + ")");
        }
      }
    }
  }
}
if (wrong.length > 0) {
  console.error("brightpath: " + wrong.length + " file(s) are not built for " + target + ":");
  for (const file of wrong) {
    console.error("  " + file);
  }
  process.exit(1);
}
console.log("brightpath: scanned " + scanned + " files; every ELF file is " + target + ".");
'
EOF

# No --platform here, on purpose: this stage uses the base image of the
# architecture being built, so node and its built-in node:sqlite match it. It
# has no RUN step, so the arm64 image builds without emulation.
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
# Docker sets HOSTNAME to the container ID; without this the server would bind to
# that name instead of to every interface.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/app/data/brightpath.db
COPY --from=checked --chown=node:node /app/.next/standalone ./
# The standalone output does not include the static assets. There is no public/ directory.
COPY --from=checked --chown=node:node /app/.next/static ./.next/static
# SQLite writes the database and its -wal and -shm files into this directory, so
# it is owned by the unprivileged user the server runs as.
COPY --from=checked --chown=node:node /app/data /app/data
# ENTRYPOINT below runs this file by name: renaming it without changing ENTRYPOINT
# would silently remove the SESSION_SECRET guard. The name deliberately differs
# from the base image's own docker-entrypoint.sh, which this image does not use.
COPY --chmod=0755 <<'EOF' /usr/local/bin/brightpath-entrypoint.sh
#!/bin/sh
set -eu
if [ -z "${SESSION_SECRET:-}" ]; then
  echo "brightpath: SESSION_SECRET is not set; refusing to start (docker run -e SESSION_SECRET=<long random string>)." >&2
  exit 1
fi
# src/lib/auth/session.ts accepts any non-empty value, so a one-character secret
# would sign cookies anyone can forge.
if [ "${#SESSION_SECRET}" -lt 32 ]; then
  echo "brightpath: SESSION_SECRET must be at least 32 characters (for example: openssl rand -hex 32)." >&2
  exit 1
fi
exec "$@"
EOF
USER node
EXPOSE 3000
# GET /api/health creates the database on its first call. Uses Node's built-in
# fetch; the image has no curl.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
# Declared explicitly, so the guard does not depend on the base image's entrypoint.
ENTRYPOINT ["/usr/local/bin/brightpath-entrypoint.sh"]
CMD ["node", "server.js"]
