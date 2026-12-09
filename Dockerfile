# syntax=docker/dockerfile:1

# 1. build : Node exigé par Vite 8 et React Router 8 (>= 22.22, voir .nvmrc)
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Réglages OIDC publics, figés dans le bundle ; l'origine de l'autorité doit être celle de connect-src (nginx.conf).
ARG VITE_OIDC_AUTHORITY=http://localhost:8081/realms/posepilot
ARG VITE_OIDC_CLIENT_ID=posepilot-front
ENV VITE_OIDC_AUTHORITY=$VITE_OIDC_AUTHORITY VITE_OIDC_CLIENT_ID=$VITE_OIDC_CLIENT_ID
RUN npm run build

# 2. runtime : nginx sans privilèges root
FROM nginx:alpine AS runtime
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html
RUN rm -f /etc/nginx/conf.d/default.conf
# Port 80 sans root : Docker (>= 20.10) ouvre les ports bas aux processus non-root du conteneur.
USER nginx
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
