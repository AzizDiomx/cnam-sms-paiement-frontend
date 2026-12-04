FROM node:22-alpine AS builder

WORKDIR /app

RUN apk update && apk upgrade --no-cache

# Optimisation du cache Docker : copie des manifestes de dépendances
COPY package*.json ./

# Installation propre et déterministe des dépendances
RUN npm ci

# Copie de l'intégralité du code source
COPY . .

# Compilation TypeScript et bundling de production Vite (sortie dans /app/dist)
RUN npm run build

FROM nginx:1.27-alpine AS runner

WORKDIR /app

LABEL maintainer="CNAM - PUSH PAIEMENT SMS"
LABEL description="Frontend Back-Office & Portail de Paiement Cotisations CMU CNAM"
LABEL version="1.0.0"

RUN apk update && apk upgrade --no-cache && \
    rm -rf /var/cache/apk/*

# Nettoyage de la page d'accueil par défaut de Nginx
RUN rm -rf /usr/share/nginx/html/*

# Copie des fichiers statiques compilés depuis l'étape de build
COPY --from=builder /app/dist /usr/share/nginx/html

# Copie de la configuration Nginx sur-mesure (SPA routing, Gzip, reverse-proxy /api)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Script d'initialisation dynamique (configuration upstream et résolveurs DNS non-bloquants)
COPY docker-entrypoint.d/ /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/*.sh && \
    sed -i 's/\r$//' /docker-entrypoint.d/*.sh

# Port d'écoute standard HTTP
EXPOSE 80

# Sonde de santé du conteneur (Healthcheck)
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/healthz || exit 1

# Démarrage de Nginx en avant-plan
CMD ["nginx", "-g", "daemon off;"]
