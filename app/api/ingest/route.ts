import { NextRequest, NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

// Configuration OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Validation de l'URL YouTube
function isValidYouTubeUrl(url: string): boolean {
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/)|youtu\.be\/)[\w-]+/;
  return youtubeRegex.test(url);
}

// Fonction pour nettoyer les fichiers temporaires
async function cleanupTempFile(filePath: string) {
  try {
    await fs.access(filePath); // Vérifier que le fichier existe
    await fs.unlink(filePath);
  } catch (error) {
    // Ignorer l'erreur si le fichier n'existe pas
    if ((error as any)?.code !== 'ENOENT') {
      console.error('Erreur lors du nettoyage:', error);
    }
  }
}

const execPromise = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const { url, summaryLanguage = 'fr', summaryLength = 'moyen' } = await request.json();

    // Validation de l'URL
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'URL manquante ou invalide' },
        { status: 400 }
      );
    }

    if (!isValidYouTubeUrl(url)) {
      return NextResponse.json(
        { error: 'URL YouTube invalide' },
        { status: 400 }
      );
    }

    // Vérification de la clé API OpenAI
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Clé API OpenAI manquante' },
        { status: 500 }
      );
    }

    // Création du dossier temporaire
    const tempDir = path.join(process.cwd(), 'temp');
    await fs.mkdir(tempDir, { recursive: true });

    const audioPath = path.join(tempDir, `audio-${Date.now()}.mp3`);

    try {
      // Téléchargement de l'audio avec yt-dlp
      const outputTemplate = audioPath.replace('.mp3', '.%(ext)s');
      
      // Commande yt-dlp via Python (simplifiée)
      const ytdlCommand = [
        'python', '-m', 'yt_dlp',
        '--extract-audio',
        '--audio-format', 'mp3', // MP3 plus compatible
        '--output', `"${outputTemplate}"`,
        '--no-playlist',
        `"${url}"`
      ].join(' ');

      console.log('Exécution de yt-dlp:', ytdlCommand);
      
      // Exécution de yt-dlp avec timeout
      const { stdout, stderr } = await execPromise(ytdlCommand, { 
        timeout: 300000, // 5 minutes max
        maxBuffer: 1024 * 1024 * 50, // 50MB buffer
        cwd: process.cwd()
      });
      
      if (stderr && !stderr.includes('Sleeping')) {
        console.warn('yt-dlp stderr:', stderr);
      }

      // Vérification que le fichier audio existe
      const audioExists = await fs.access(audioPath).then(() => true).catch(() => false);
      if (!audioExists) {
        throw new Error('Échec du téléchargement audio - fichier non trouvé');
      }

      // Transcription avec Whisper
      const audioFile = await fs.readFile(audioPath);
      
      // Création d'un File object pour l'API OpenAI
      const file = new File([new Uint8Array(audioFile)], 'audio.mp3', { type: 'audio/mpeg' });

      const transcription = await openai.audio.transcriptions.create({
        file: file,
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['segment']
      });

      // Nettoyage du fichier temporaire
      await cleanupTempFile(audioPath);

      // Résumé avec GPT dans la langue choisie
      const languageNames = {
        'fr': 'français',
        'en': 'anglais',
        'es': 'espagnol',
        'de': 'allemand',
        'it': 'italien',
        'pt': 'portugais',
        'nl': 'néerlandais',
        'pl': 'polonais',
        'ru': 'russe',
        'ja': 'japonais',
        'ko': 'coréen',
        'zh': 'chinois',
        'ar': 'arabe',
        'hi': 'hindi'
      };

      // Prompts personnalisés selon la longueur
      const getPromptByLength = (length: string, language: string) => {
        const lang = languageNames[language as keyof typeof languageNames] || 'français';
        
        switch (length) {
          case 'court':
            return `
Voici une transcription d'une vidéo YouTube. Crée un résumé COURT et CONCIS en ${lang} avec :

1. **TL;DR** (2-3 phrases maximum)
2. **Points clés** (3-5 bullets courts et percutants)
3. **Conclusion** (1-2 phrases sur l'essentiel à retenir)

Garde le résumé sous 200 mots. Sois direct et va à l'essentiel.

IMPORTANT : Réponds UNIQUEMENT en ${lang}.

Transcription :
${transcription.text}
`;

          case 'long':
            return `
Voici une transcription d'une vidéo YouTube. Crée un résumé DÉTAILLÉ et COMPLET en ${lang} avec :

1. **Introduction** (contexte et objectif de la vidéo)
2. **TL;DR** (3-4 phrases de synthèse)
3. **Analyse détaillée** (développement complet des idées principales)
4. **Points clés** (8-12 bullets avec explications détaillées)
5. **Plan chronologique détaillé** (5-8 sections avec timecodes et explications)
6. **Citations importantes** (extraits marquants de la transcription)
7. **Implications et perspectives** (analyse critique et ouvertures)
8. **Actions concrètes à retenir** (étapes pratiques détaillées)
9. **Conclusion approfondie** (synthèse et recommandations)

Vise 500-800 mots. Sois exhaustif et analytique. Développe chaque section en profondeur.

IMPORTANT : Réponds UNIQUEMENT en ${lang}.

Transcription :
${transcription.text}
`;

          default: // moyen
            return `
Voici une transcription d'une vidéo YouTube. Crée un résumé ÉQUILIBRÉ en ${lang} avec :

1. **TL;DR** (3-4 phrases de synthèse)
2. **Points clés** (6-8 bullets bien développés)
3. **Plan chronologique** (4-6 sections avec timecodes et explications)
4. **Citations marquantes** (2-3 extraits importants)
5. **Actions à retenir** (étapes pratiques concrètes)
6. **Conclusion** (synthèse et perspective)

Vise 300-500 mots. Équilibre entre concision et détail.

IMPORTANT : Réponds UNIQUEMENT en ${lang}.

Transcription :
${transcription.text}
`;
        }
      };

      const summaryPrompt = getPromptByLength(summaryLength, summaryLanguage);

      // Paramètres selon la longueur du résumé
      const getModelParams = (length: string) => {
        switch (length) {
          case 'court':
            return {
              max_tokens: 500,
              temperature: 0.2,
              systemPrompt: 'Tu es un assistant spécialisé dans la création de résumés courts et percutants de contenus vidéo.'
            };
          case 'long':
            return {
              max_tokens: 2000,
              temperature: 0.4,
              systemPrompt: 'Tu es un assistant spécialisé dans la création de résumés détaillés et analytiques de contenus vidéo.'
            };
          default: // moyen
            return {
              max_tokens: 1200,
              temperature: 0.3,
              systemPrompt: 'Tu es un assistant spécialisé dans la création de résumés équilibrés et structurés de contenus vidéo.'
            };
        }
      };

      const modelParams = getModelParams(summaryLength);

      const summary = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: modelParams.systemPrompt
          },
          {
            role: 'user',
            content: summaryPrompt
          }
        ],
        max_tokens: modelParams.max_tokens,
        temperature: modelParams.temperature
      });

      // Retour de la réponse
      return NextResponse.json({
        success: true,
        data: {
          transcription: {
            text: transcription.text,
            segments: transcription.segments,
            language: transcription.language,
            duration: transcription.duration
          },
          summary: summary.choices[0]?.message?.content || 'Résumé non disponible',
          summaryLanguage: summaryLanguage,
          summaryLength: summaryLength,
          url: url,
          timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      // Nettoyage en cas d'erreur
      await cleanupTempFile(audioPath);
      throw error;
    }

  } catch (error) {
    console.error('Erreur lors du traitement:', error);
    
    let errorMessage = 'Erreur interne du serveur';
    if (error instanceof Error) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { message: 'Endpoint pour l\'ingestion de vidéos YouTube' },
    { status: 200 }
  );
}
