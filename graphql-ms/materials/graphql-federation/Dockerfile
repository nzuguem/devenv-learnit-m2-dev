# syntax=docker/dockerfile:1
# Dockerfile commun aux 4 services (gateway + 3 subgraphs).
# Les cibles sont décrites dans docker-bake.hcl : `docker buildx bake`
ARG NODE_VERSION=24.13.1

# 1. Build : installe toutes les dépendances et compile le TypeScript
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run build

# 2. Runtime : uniquement les dépendances de production et le code compilé
FROM node:${NODE_VERSION}-alpine
# Port du service, fourni par docker-bake.hcl (4000 = gateway)
ARG PORT=4000
WORKDIR /usr/src/app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev
COPY --from=build /usr/src/app/dist ./dist
USER node
EXPOSE ${PORT}
CMD ["npm", "start"]
