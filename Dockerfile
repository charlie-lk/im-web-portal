# ---- Base image ----
FROM node:20-alpine

# ---- App directory ----
WORKDIR /usr/src/app

# ---- Install dependencies first (better layer caching) ----
COPY package*.json ./
RUN npm install --omit=dev

# ---- Copy application source ----
COPY server.js ./
COPY public ./public

# ---- Run as non-root user (image already ships a 'node' user) ----
USER node

# ---- Network ----
EXPOSE 3000
ENV PORT=3000

# ---- Healthcheck ----
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# ---- Start ----
CMD ["node", "server.js"]
