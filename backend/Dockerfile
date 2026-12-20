# Stage 1: build the C core with the Makefile
FROM gcc:13 AS core
WORKDIR /src
COPY Makefile ./
COPY src ./src
COPY tools ./tools
RUN make

# Stage 2: Node backend + the compiled core
FROM node:22-slim
WORKDIR /app
COPY --from=core /src/build/memlab-core ./build/memlab-core
COPY backend/package.json ./backend/
RUN cd backend && npm install --omit=dev --no-audit --no-fund
COPY backend/src ./backend/src
WORKDIR /app/backend
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
