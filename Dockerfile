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

FROM ${NODE_IMAGE} AS builder
WORKDIR /app
# The build must not create a database file that could be traced into the image.
ENV NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_PATH=:memory:
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
# Docker sets HOSTNAME to the container ID; without this the server would bind to
# that name instead of to every interface.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/app/data/brightpath.db
# SQLite writes the database and its -wal and -shm files into this directory, so
# the directory is owned by the unprivileged user the server runs as.
RUN mkdir -p /app/data && chown node:node /app /app/data
COPY --from=builder --chown=node:node /app/.next/standalone ./
# The standalone output does not include the static assets. There is no public/ directory.
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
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
