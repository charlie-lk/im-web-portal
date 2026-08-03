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
#USER node



# ---- Start ----
CMD ["node", "server.js"]
