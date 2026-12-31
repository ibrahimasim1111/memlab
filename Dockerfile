# Sprint 4: ONE container for the public host (Render). It holds the C core, the API and the React app.
# docker-compose.yml still uses backend/Dockerfile and frontend/Dockerfile.

# Stage 1: build the C core with the Makefile
FROM gcc:13 AS core
WORKDIR /src
COPY Makefile ./
COPY src ./src
COPY tools ./tools
RUN make

# Stage 2: build the React app
FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend ./
RUN npm run build

# Stage 3: Node runs the API, starts the C core and also serves the React files
FROM node:22-slim
WORKDIR /app
COPY --from=core /src/build/memlab-core ./build/memlab-core
COPY --from=web /web/dist ./public
COPY backend/package.json ./backend/
RUN cd backend && npm install --omit=dev --no-audit --no-fund
COPY backend/src ./backend/src
WORKDIR /app/backend
ENV NODE_ENV=production PUBLIC_DIR=/app/public SEED=1
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
