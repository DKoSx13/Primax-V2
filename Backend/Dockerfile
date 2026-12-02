FROM node:22.21.1-bookworm-slim@sha256:25b3eb23a00590b7499f2a2ce939322727fcce1b15fdd69754fcd09536a3ae2c AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
COPY package*.json ./
RUN test "$(npm --version)" = "10.9.4" && npm ci --no-audit --no-fund
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig*.json ./
COPY src ./src
COPY services/catalog/src ./services/catalog/src
COPY services/identity/src ./services/identity/src
COPY services/administration/src ./services/administration/src
COPY services/commerce/src ./services/commerce/src
COPY scripts ./scripts
RUN npm run build

FROM build AS compose-init
USER node
CMD ["node", "scripts/compose-bootstrap.cjs"]

FROM build AS test
COPY test ./test
COPY gateway ./gateway
COPY jest.config.cjs eslint.config.cjs .prettierrc.json ./
CMD ["npm", "test"]

FROM build AS prod-deps
RUN npm prune --omit=dev --no-audit --no-fund

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package*.json ./
COPY scripts ./scripts
COPY gateway ./gateway
USER node
EXPOSE 3000
CMD ["node", "dist/src/main.js"]

# Compile domains serially so Compose can build all targets on a classroom VM.
FROM build AS domain-build
COPY services/identity/tsconfig.build.json ./services/identity/tsconfig.build.json
COPY services/catalog/tsconfig.build.json ./services/catalog/tsconfig.build.json
COPY services/commerce/tsconfig.build.json ./services/commerce/tsconfig.build.json
COPY services/administration/tsconfig.build.json ./services/administration/tsconfig.build.json
RUN npm run build:identity && npm run build:catalog && npm run build:commerce && npm run build:administration

FROM domain-build AS domain-deps
RUN npm prune --omit=dev --no-audit --no-fund

FROM base AS domain-runtime
ENV NODE_ENV=production
COPY --from=domain-deps /app/node_modules ./node_modules
COPY package*.json ./
USER node
EXPOSE 3000

FROM domain-runtime AS identity
LABEL io.primax.service="identity"
COPY --from=domain-build /app/services/identity/dist ./services/identity/dist
CMD ["node", "services/identity/dist/src/apps/identity/main.js"]

FROM domain-runtime AS catalog
LABEL io.primax.service="catalog"
COPY --from=domain-build /app/services/catalog/dist ./services/catalog/dist
CMD ["node", "services/catalog/dist/src/apps/catalog/main.js"]

FROM domain-runtime AS commerce
LABEL io.primax.service="commerce"
COPY --from=domain-build /app/services/commerce/dist ./services/commerce/dist
CMD ["node", "services/commerce/dist/src/apps/commerce/main.js"]

FROM domain-runtime AS administration
LABEL io.primax.service="administration"
COPY --from=domain-build /app/services/administration/dist ./services/administration/dist
CMD ["node", "services/administration/dist/src/apps/administration/main.js"]
