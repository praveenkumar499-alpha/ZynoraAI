# Production Dockerfile for Zynora 2.0 (Zyngram Intelligence Platform)
FROM node:20-alpine

# Install build dependencies for better-sqlite3 native bindings
RUN apk add --no-cache python3 make g++ gcc

WORKDIR /app

# Copy dependency definitions
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy application source code
COPY . .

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
