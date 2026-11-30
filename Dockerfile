# Nishan — Production Dockerfile
# Serves the Nishan Web App and Sarvam AI Backend Proxy on port 3000

# Stage 1: Build Web Bundle
FROM node:20-alpine AS builder
WORKDIR /app

# Copy dependency specifications
COPY package*.json ./

# Install build dependencies
RUN npm install --legacy-peer-deps

# Copy full application source (.env is excluded by .dockerignore)
COPY . ./

# Build clean production web export without any baked secrets
RUN npx expo export -p web

# Stage 2: Minimal Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Copy server (pure native Node.js HTTP/fs/path — zero external runtime dependencies)
COPY package.json ./
COPY server/ ./server/
COPY --from=builder /app/dist/ ./dist/

# Expose web application port
EXPOSE 3000

# Health check to ensure the server is serving traffic
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/health || exit 1

# Start the Nishan server serving the SPA frontend and proxy API
CMD ["node", "server/index.js"]
