FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 STRAPI_TELEMETRY_DISABLED=true
COPY package.json package-lock.json ./
COPY web/package.json web/
COPY cms/package.json cms/
COPY scripts/patch-koa-session.cjs scripts/

FROM base AS build-deps
RUN npm ci --no-audit --no-fund

FROM build-deps AS web-build
COPY web web
RUN npm run build --workspace @eclosen/next

FROM node:24-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=web-build --chown=node:node /app/web/.next/standalone ./
COPY --from=web-build --chown=node:node /app/web/.next/static ./web/.next/static
COPY --from=web-build --chown=node:node /app/web/public ./web/public
USER node
EXPOSE 3000
CMD ["node", "web/server.js"]

FROM build-deps AS cms-build
COPY cms cms
RUN PUBLIC_URL=http://127.0.0.1:1337 npm run build --workspace @eclosen/strapi

FROM base AS cms
ENV NODE_ENV=production
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=cms-build --chown=node:node /app/cms ./cms
RUN install -d -o node -g node -m 0755 /app/cms/database/migrations /app/cms/public/uploads \
    && chown node:node /app/cms
USER node
EXPOSE 1337
CMD ["npm", "run", "start", "--workspace", "@eclosen/strapi"]
