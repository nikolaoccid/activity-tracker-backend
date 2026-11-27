# Production image: compile with the Nest CLI, run the compiled output as a non-root user.
FROM node:22-alpine AS build
WORKDIR /app
# bcrypt is a native module; the build tools are only needed when no prebuilt binary matches
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts && npm rebuild bcrypt
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
# Liveness only: readiness (database) is for the orchestrator's traffic decisions, not for restarts.
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health/live').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/main"]
