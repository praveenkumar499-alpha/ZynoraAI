# Production Dockerfile for Zynora 2.0 (Zyngram Intelligence Platform)
FROM node:22-bookworm-slim

# Install build dependencies for better-sqlite3 native bindings and healthcheck tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    gcc \
    wget \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy dependency definitions
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy application source code
COPY . .

# Ensure SQLite data directory exists
RUN mkdir -p /app/data

# Expose server port
EXPOSE 4000

# Set environment
ENV NODE_ENV=production
ENV PORT=4000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4000/api/health || exit 1

# Start production server
CMD ["node", "server/server.js"]

