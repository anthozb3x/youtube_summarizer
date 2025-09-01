FROM node:18-alpine

# Installer les dépendances système
RUN apk add --no-cache \
    python3 \
    py3-pip \
    ffmpeg \
    curl

# Installer yt-dlp
RUN pip3 install yt-dlp

# Créer le répertoire de l'application
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances Node.js
RUN npm ci --only=production

# Copier le code source
COPY . .

# Créer le dossier temp
RUN mkdir -p temp

# Build de l'application
RUN npm run build

# Exposer le port
EXPOSE 3000

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=3000

# Démarrer l'application
CMD ["npm", "start"]
