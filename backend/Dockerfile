# Multi-stage Dockerfile pour ARAS Backend (Node.js + TypeScript)
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm install --production --silent
COPY --from=builder /app/dist ./dist

# Création du répertoire uploads
RUN mkdir -p uploads/activites uploads/projets uploads/membres uploads/documents uploads/justificatifs

EXPOSE 3000
CMD ["node", "dist/server.js"]
