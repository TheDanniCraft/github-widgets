# The page and the dependencies are the same on every platform, so prepare them only once.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json vite.config.mjs ./
RUN npm ci
COPY src ./src
COPY docs/icons.mjs ./docs/icons.mjs
COPY templates ./templates
RUN npm run build && rm -rf src/page && npm ci --omit=dev

# Alpine's own Node.js is much smaller than the official image and comes without npm.
FROM alpine:3.25 AS runtime
RUN apk add --no-cache nodejs && addgroup -g 1000 node && adduser -D -u 1000 -G node node
WORKDIR /app
COPY package.json LICENSE THIRD-PARTY-NOTICES.txt ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/src ./src
COPY --from=build /app/dist ./dist
RUN mkdir data && chown node:node data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "src/server.mjs"]

FROM runtime AS test
USER root
COPY test ./test
COPY src/page ./src/page
COPY templates ./templates
RUN chown node:node /app
USER node
HEALTHCHECK NONE
CMD ["node", "--test"]

FROM runtime AS production
