# 🚀 Démarrage rapide - YouTube Summarizer

## Prérequis minimaux

1. **Node.js 18+** installé
2. **Clé API OpenAI** (https://platform.openai.com/api-keys)
3. **yt-dlp** et **ffmpeg** installés sur votre système

## Installation express (5 minutes)

### 1. Installer les outils système

**Windows (PowerShell en admin):**
```powershell
# Avec Chocolatey
choco install yt-dlp ffmpeg

# Ou télécharger manuellement et ajouter au PATH
```

**macOS:**
```bash
brew install yt-dlp ffmpeg
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update && sudo apt install ffmpeg
sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
sudo chmod +x /usr/local/bin/yt-dlp
```

### 2. Configuration du projet

```bash
# Installer les dépendances
npm install

# Configurer l'environnement
cp env.example .env.local

# Éditer .env.local avec votre clé OpenAI
# OPENAI_API_KEY=sk-...
```

### 3. Démarrer l'application

```bash
npm run dev
```

Ouvrez http://localhost:3000 🎉

## Test rapide

1. Copiez une URL YouTube courte (< 5 min)
2. Acceptez les conditions
3. Cliquez sur "Transcrire et résumer"
4. Attendez le résultat !

## Problèmes fréquents

### ❌ "yt-dlp not found"
- Vérifiez que `yt-dlp` est dans votre PATH
- Testez : `yt-dlp --version`

### ❌ "ffmpeg not found"  
- Vérifiez que `ffmpeg` est dans votre PATH
- Testez : `ffmpeg -version`

### ❌ "Invalid API key"
- Vérifiez votre clé OpenAI dans `.env.local`
- Assurez-vous d'avoir des crédits sur votre compte

### ❌ "Rate limited"
- Attendez 1 heure ou redémarrez le serveur
- En production, utilisez Redis pour le rate limiting

## Déploiement rapide avec Docker

```bash
# Build et démarrage
docker-compose up -d

# Vérifier les logs
docker-compose logs -f
```

## Support

- 📖 README complet : `README.md`
- 🐛 Issues : Créez une issue GitHub
- 💬 Questions : Consultez la documentation
