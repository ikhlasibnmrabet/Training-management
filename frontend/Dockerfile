# =========================
# 1. Build Stage
# =========================
FROM node:18-alpine AS builder

# Définir le dossier de travail
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci

# Copier tout le code source
COPY . .

# Builder l'application React (les fichiers statiques seront dans /app/dist ou /app/build selon ton projet)
RUN npm run build

# =========================
# 2. Production Stage
# =========================
FROM nginx:alpine

# Copier les fichiers construits vers le dossier Nginx
COPY --from=builder /app/dist /usr/share/nginx/html

# Copier la config Nginx
COPY nginx/default.conf /etc/nginx/conf.d/default.conf

# Exposer le port
EXPOSE 80

# Lancer Nginx
CMD ["nginx", "-g", "daemon off;"]
