FROM node:24-alpine AS runtime
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.mjs stores.mjs days.mjs themes.mjs community-themes.mjs ./
COPY widgets ./widgets
COPY LICENSE THIRD-PARTY-NOTICES.txt ./
COPY public ./public
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]

FROM runtime AS test
USER root
COPY *.test.mjs ./
RUN chown node:node /app
USER node
HEALTHCHECK NONE
CMD ["npm", "test"]

FROM runtime AS production
