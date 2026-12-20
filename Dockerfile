# syntax=docker/dockerfile:1

# Self-hosting image. The SQLite database is written to /app/data, which
# docker-compose mounts as a named volume so it survives image rebuilds.
FROM node:20-bookworm-slim

WORKDIR /app

# Install dependencies first so this layer is cached across rebuilds.
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest and build.
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "run", "start"]
