# 🎬 YouTube Summarizer

Une application web moderne pour transcrire et résumer automatiquement vos vidéos YouTube avec l'IA.

## ✨ Fonctionnalités

- **🎥 Prévisualisation** : Miniature YouTube en temps réel
- **🎧 Transcription** : Conversion audio vers texte avec OpenAI Whisper
- **🧠 Résumé IA** : Génération de résumés intelligents avec GPT
- **🌍 Multi-langues** : Support de 14 langues différentes
- **📏 Longueurs variables** : Résumés courts, moyens ou longs
- **💾 Historique local** : Sauvegarde automatique dans IndexedDB
- **📱 Interface moderne** : Design élégant avec shadcn/ui
- **⚡ Popup de traitement** : Suivi en temps réel des étapes

## 🚀 Technologies utilisées

- **Frontend** : Next.js 14, React, TypeScript
- **UI** : shadcn/ui, Tailwind CSS, Lucide Icons
- **IA** : OpenAI Whisper API, OpenAI GPT API
- **Audio** : yt-dlp, ffmpeg
- **Stockage** : IndexedDB (client-side)
- **Déploiement** : Docker, Docker Compose

## 🛠️ Installation

### Prérequis
- Node.js 18+ 
- Python 3.8+ (pour yt-dlp)
- ffmpeg installé globalement
- Clé API OpenAI

### Étapes d'installation

1. **Cloner le repository**
```bash
git clone git@github.com:anthozb3x/youtube_summarizer.git
cd youtube_summarizer
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configuration des variables d'environnement**
```bash
cp .env.example .env
# Éditer .env et ajouter votre OPENAI_API_KEY
```

4. **Lancer l'application**
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:3000`

## 🔧 Configuration

### Variables d'environnement

```env
OPENAI_API_KEY=your_openai_api_key_here
```

### Installation de yt-dlp et ffmpeg

#### Windows
```bash
# yt-dlp
pip install yt-dlp

# ffmpeg (via chocolatey)
choco install ffmpeg
```

#### macOS
```bash
# yt-dlp
pip3 install yt-dlp

# ffmpeg
brew install ffmpeg
```

#### Linux
```bash
# yt-dlp
pip3 install yt-dlp

# ffmpeg
sudo apt update && sudo apt install ffmpeg
```

## 📖 Utilisation

1. **Collez l'URL YouTube** dans le champ de saisie
2. **Vérifiez la miniature** qui s'affiche automatiquement
3. **Choisissez la langue** et la longueur du résumé
4. **Acceptez les conditions** d'utilisation
5. **Cliquez sur "Transcrire et résumer"**
6. **Suivez le progrès** dans la popup modale
7. **Consultez le résultat** formaté et lisible

## 🎨 Interface

- **Thème moderne** : Design sombre/bleu avec gradients
- **Animations fluides** : Transitions et micro-interactions
- **Responsive** : Adaptation mobile et desktop
- **Accessibilité** : Navigation clavier et lecteurs d'écran

## 🔒 Sécurité

- **Rate limiting** : Protection contre les abus
- **Validation** : Vérification des URLs YouTube
- **Headers de sécurité** : Protection XSS et CSRF
- **Variables d'environnement** : Gestion sécurisée des clés API

## 🐳 Déploiement avec Docker

### Build de l'image
```bash
docker build -t youtube-summarizer .
```

### Lancement avec Docker Compose
```bash
docker-compose up -d
```

## 📝 Structure du projet

```
youtube_summarizer/
├── app/                    # App Router Next.js
│   ├── api/               # Routes API
│   │   ├── ingest/        # Traitement des vidéos
│   │   └── health/        # Health check
│   ├── globals.css        # Styles globaux
│   ├── layout.tsx         # Layout principal
│   └── page.tsx           # Page d'accueil
├── components/             # Composants shadcn/ui
├── lib/                    # Utilitaires
│   └── indexeddb.ts       # Gestion de l'historique
├── public/                 # Assets statiques
├── Dockerfile              # Configuration Docker
├── docker-compose.yml      # Orchestration Docker
└── package.json            # Dépendances et scripts
```

## 🤝 Contribution

1. Fork le projet
2. Créez une branche feature (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## ⚠️ Avertissement légal

Cette application est destinée à un usage éducatif et personnel uniquement. Assurez-vous de respecter les conditions d'utilisation de YouTube et les droits d'auteur. Utilisez uniquement vos propres vidéos ou du contenu libre de droits.

## 🆘 Support

Pour toute question ou problème :
- Ouvrez une issue sur GitHub
- Consultez la documentation
- Vérifiez les logs de l'application

---

**Développé avec ❤️ par anthozb3x**