# The page is the same on every platform, so build it only once.
FROM --platform=$BUILDPLATFORM node:26-alpine AS page
WORKDIR /app
COPY package.json package-lock.json vite.config.mjs ./
RUN npm ci
COPY src ./src
RUN npm run build

FROM node:26-alpine AS runtime
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY --from=page /app/dist ./dist
COPY LICENSE THIRD-PARTY-NOTICES.txt ./
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "src/server.mjs"]

FROM runtime AS test
USER root
COPY test ./test
RUN chown node:node /app
USER node
HEALTHCHECK NONE
CMD ["npm", "test"]

FROM runtime AS production
