'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Play, 
  Download, 
  History, 
  AlertCircle, 
  CheckCircle, 
  Clock,
  Globe,
  FileText,
  Trash2,
  Video,
  Languages,
  Settings,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Loader2,
  X
} from 'lucide-react';
import { 
  saveToHistory, 
  getHistory, 
  clearHistory,
  exportHistoryToMarkdown,
  downloadMarkdown,
  type HistoryItem 
} from '@/lib/indexeddb';

interface ProcessingState {
  isProcessing: boolean;
  step: 'download' | 'transcribe' | 'summarize' | 'complete' | null;
  progress: number;
}

interface SummaryResult {
  transcription: {
    text: string;
    segments?: any[];
    language?: string;
    duration?: number;
  };
  summary: string;
  summaryLanguage?: string;
  summaryLength?: string;
  url: string;
  timestamp: string;
}

// Fonction pour obtenir le nom de la langue
function getLanguageName(langCode: string): string {
  const languageNames: { [key: string]: string } = {
    'fr': 'Français',
    'en': 'English',
    'es': 'Español',
    'de': 'Deutsch',
    'it': 'Italiano',
    'pt': 'Português',
    'nl': 'Nederlands',
    'pl': 'Polski',
    'ru': 'Русский',
    'ja': '日本語',
    'ko': '한국어',
    'zh': '中文',
    'ar': 'العربية',
    'hi': 'हिन्दी'
  };
  return languageNames[langCode] || 'Français';
}

// Fonction pour obtenir le nom de la longueur
function getLengthName(lengthCode: string): string {
  const lengthNames: { [key: string]: string } = {
    'court': 'Court',
    'moyen': 'Moyen',
    'long': 'Long'
  };
  return lengthNames[lengthCode] || 'Moyen';
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [summaryLanguage, setSummaryLanguage] = useState('fr');
  const [summaryLength, setSummaryLength] = useState('moyen');
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<ProcessingState>({
    isProcessing: false,
    step: null,
    progress: 0
  });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activeTab, setActiveTab] = useState('new');
  const [videoPreview, setVideoPreview] = useState<{
    id: string;
    title: string;
    channel: string;
    duration: string;
    thumbnail: string;
  } | null>(null);
  const [showProcessingModal, setShowProcessingModal] = useState(false);

  // Charger l'historique au démarrage
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const items = await getHistory();
      setHistory(items);
    } catch (error) {
      console.error('Erreur lors du chargement de l\'historique:', error);
    }
  };

  const isValidYouTubeUrl = (url: string): boolean => {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/)|youtu\.be\/)[\w-]+/;
    return youtubeRegex.test(url);
  };

  const extractYouTubeId = (url: string): string | null => {
    const regex = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    setError(null);
    setResult(null);
    
    // Effacer la prévisualisation précédente
    setVideoPreview(null);
    
    if (newUrl.trim() && isValidYouTubeUrl(newUrl)) {
      const videoId = extractYouTubeId(newUrl);
      if (videoId) {
        console.log('Video ID détecté:', videoId); // Debug
        // Créer une prévisualisation basique
        setVideoPreview({
          id: videoId,
          title: 'Chargement...',
          channel: 'Chargement...',
          duration: '--:--',
          thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
        });
        
        // Ici on pourrait faire un appel API pour récupérer les vraies métadonnées
        // Pour l'instant, on utilise juste la miniature
      }
    }
  };

  const simulateProgress = (step: ProcessingState['step']) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress >= 90) {
        clearInterval(interval);
        progress = 90;
      }
      setProcessing(prev => ({ ...prev, progress }));
    }, 500);
    return interval;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!consent) {
      setError('Vous devez accepter les conditions d\'utilisation');
      return;
    }

    if (!url.trim()) {
      setError('Veuillez entrer une URL YouTube');
      return;
    }

    if (!isValidYouTubeUrl(url)) {
      setError('URL YouTube invalide');
      return;
    }

    setError(null);
    setResult(null);
    setProcessing({ isProcessing: true, step: 'download', progress: 0 });
    setShowProcessingModal(true);

    try {
      // Simulation du progrès pour chaque étape
      let progressInterval = simulateProgress('download');

      // Attendre un peu avant de passer à la transcription
      setTimeout(() => {
        clearInterval(progressInterval);
        setProcessing({ isProcessing: true, step: 'transcribe', progress: 0 });
        progressInterval = simulateProgress('transcribe');
      }, 2000);

      // Appel à l'API
      const response = await fetch('/api/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          url: url.trim(),
          summaryLanguage: summaryLanguage,
          summaryLength: summaryLength
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors du traitement');
      }

      // Finalisation
      clearInterval(progressInterval);
      setProcessing({ isProcessing: true, step: 'summarize', progress: 90 });

      setTimeout(() => {
        setProcessing({ isProcessing: true, step: 'complete', progress: 100 });
        setResult(data.data);

        // Sauvegarder dans l'historique
        const historyItem: HistoryItem = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          url: data.data.url,
          summary: data.data.summary,
          transcription: data.data.transcription.text,
          timestamp: data.data.timestamp,
          duration: data.data.transcription.duration,
          language: data.data.transcription.language,
          summaryLanguage: data.data.summaryLanguage,
          summaryLength: data.data.summaryLength
        };

        saveToHistory(historyItem).then(() => {
          loadHistory();
        });

        setTimeout(() => {
          setProcessing({ isProcessing: false, step: null, progress: 0 });
          setShowProcessingModal(false);
        }, 1000);
      }, 1000);

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Une erreur est survenue');
      setProcessing({ isProcessing: false, step: null, progress: 0 });
      setShowProcessingModal(false);
    }
  };

  const handleExportHistory = async () => {
    const markdown = exportHistoryToMarkdown(history);
    downloadMarkdown(markdown, `youtube-summarizer-${new Date().toISOString().split('T')[0]}.md`);
  };

  const handleClearHistory = async () => {
    if (confirm('Êtes-vous sûr de vouloir supprimer tout l\'historique ?')) {
      await clearHistory();
      setHistory([]);
    }
  };

  const getStepText = (step: ProcessingState['step']) => {
    switch (step) {
      case 'download': return 'Téléchargement de l\'audio...';
      case 'transcribe': return 'Transcription avec Whisper...';
      case 'summarize': return 'Génération du résumé...';
      case 'complete': return 'Terminé !';
      default: return '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header moderne avec animation */}
        <header className="text-center mb-12 animate-in slide-in-from-top-4 duration-1000">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl shadow-lg">
              <Video className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              YouTube Summarizer
            </h1>
          </div>
          <p className="text-xl text-gray-600 font-medium">
            Transcrivez et résumez vos vidéos YouTube avec l&apos;IA
          </p>
          <div className="mt-4 flex items-center justify-center gap-6 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Sparkles className="h-4 w-4" />
              IA avancée
            </span>
            <span className="flex items-center gap-1">
              <Languages className="h-4 w-4" />
              Multi-langues
            </span>
            <span className="flex items-center gap-1">
              <Globe className="h-4 w-4" />
              Gratuit
            </span>
          </div>
        </header>

        {/* Interface à onglets moderne */}
        <div className="animate-in fade-in-50 duration-700 delay-300">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="new" className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                Nouvelle transcription
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                Historique ({history.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="new" className="space-y-6">
              {/* Avertissement légal */}
              <Alert className="border-amber-200 bg-amber-50 animate-in slide-in-from-left-4 duration-500">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  <strong>Avertissement :</strong> Le téléchargement de contenu YouTube peut contrevenir aux CGU. 
                  Utilisez uniquement vos propres vidéos ou du contenu libre de droits.
                </AlertDescription>
              </Alert>

              {/* Formulaire principal */}
              <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm animate-in slide-in-from-bottom-4 duration-700">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Sparkles className="h-5 w-5 text-blue-600" />
                    </div>
                    Nouvelle transcription
                  </CardTitle>
                  <CardDescription className="text-base">
                    Collez l&apos;URL d&apos;une vidéo YouTube pour la transcrire et la résumer avec l&apos;IA
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* URL Input avec design amélioré */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">URL YouTube</label>
                      <div className="relative">
                        <Video className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input
                          type="url"
                          placeholder="https://youtube.com/watch?v=..."
                          value={url}
                          onChange={(e) => handleUrlChange(e.target.value)}
                          disabled={processing.isProcessing}
                          className="pl-10 text-lg h-12 border-2 focus:border-blue-500 transition-all"
                        />
                      </div>

                      {/* Prévisualisation de la vidéo */}
                      {videoPreview && (
                        <div className="mt-4 animate-in slide-in-from-top-4 duration-500">
                          <img
                            src={videoPreview.thumbnail}
                            alt="Miniature YouTube"
                            className="w-full max-w-2xl h-auto rounded-xl shadow-2xl border-4 border-white/50"
                            onError={(e) => {
                              // Fallback vers une image par défaut si la miniature échoue
                              (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${videoPreview.id}/hqdefault.jpg`;
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Options avancées avec animation */}
                    <div className="space-y-4">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="w-full justify-between p-4 h-auto border-2 border-dashed border-gray-200 hover:border-blue-300 transition-all"
                      >
                        <span className="flex items-center gap-2">
                          <Settings className="h-4 w-4" />
                          Options avancées
                        </span>
                        {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>

                      {showAdvanced && (
                        <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Langue du résumé */}
                            <div className="space-y-2">
                              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                                <Languages className="h-4 w-4" />
                                Langue du résumé
                              </label>
                              <select
                                value={summaryLanguage}
                                onChange={(e) => setSummaryLanguage(e.target.value)}
                                disabled={processing.isProcessing}
                                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 transition-all"
                              >
                                <option value="fr">🇫🇷 Français</option>
                                <option value="en">🇺🇸 English</option>
                                <option value="es">🇪🇸 Español</option>
                                <option value="de">🇩🇪 Deutsch</option>
                                <option value="it">🇮🇹 Italiano</option>
                                <option value="pt">🇵🇹 Português</option>
                                <option value="nl">🇳🇱 Nederlands</option>
                                <option value="pl">🇵🇱 Polski</option>
                                <option value="ru">🇷🇺 Русский</option>
                                <option value="ja">🇯🇵 日本語</option>
                                <option value="ko">🇰🇷 한국어</option>
                                <option value="zh">🇨🇳 中文</option>
                                <option value="ar">🇸🇦 العربية</option>
                                <option value="hi">🇮🇳 हिन्दी</option>
                              </select>
        </div>

                            {/* Longueur du résumé */}
                            <div className="space-y-2">
                              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Longueur du résumé
                              </label>
                              <select
                                value={summaryLength}
                                onChange={(e) => setSummaryLength(e.target.value)}
                                disabled={processing.isProcessing}
                                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 transition-all"
                              >
                                <option value="court">📄 Court (3-5 paragraphes)</option>
                                <option value="moyen">📋 Moyen (6-10 paragraphes)</option>
                                <option value="long">📚 Long (10+ paragraphes détaillés)</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* Consentement */}
                    <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg border">
                      <input
                        type="checkbox"
                        id="consent"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        disabled={processing.isProcessing}
                        className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="consent" className="text-sm text-gray-700 leading-relaxed">
                        J'accepte les conditions d'utilisation et confirme avoir le droit d'utiliser ce contenu
                      </label>
                    </div>

                    {/* Bouton de soumission */}
                    <Button
                      type="submit"
                      disabled={processing.isProcessing || !consent || !url.trim()}
                      className="w-full text-lg py-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transform transition-all duration-200 hover:scale-[1.02] disabled:scale-100"
                    >
                      {processing.isProcessing ? (
                        <>
                          <Clock className="mr-2 h-5 w-5 animate-spin" />
                          {getStepText(processing.step)}
                        </>
                      ) : (
                        <>
                          <Play className="mr-2 h-5 w-5" />
                          Transcrire et résumer
                        </>
                      )}
                    </Button>
                  </form>



                  {/* Erreur */}
                  {error && (
                    <Alert className="mt-6 border-red-200 bg-red-50 animate-in slide-in-from-left-2 duration-300">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <AlertDescription className="text-red-800 font-medium">
                        {error}
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>

              {/* Résultat */}
              {result && (
                <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm animate-in slide-in-from-bottom-4 duration-700">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center justify-between text-2xl">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        </div>
                        Résumé généré
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Terminé
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      <div className="flex flex-wrap gap-4 text-sm">
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {result.transcription.language || 'Auto'}
                        </Badge>
                        {result.transcription.duration && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {Math.round(result.transcription.duration / 60)} min
                          </Badge>
                        )}
                        <Badge variant="outline" className="flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          {getLengthName(result.summaryLength || 'moyen')} en {getLanguageName(result.summaryLanguage || 'fr')}
                        </Badge>
                      </div>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-purple-600" />
                        Résumé IA
                      </h3>
                      <div className="bg-gradient-to-br from-blue-50 to-purple-50 p-6 rounded-xl border border-blue-100">
                        <div className="prose prose-sm max-w-none text-gray-800">
                          {result.summary.split('\n').map((line, index) => {
                            if (line.startsWith('### ')) {
                              // Titres de section
                              return (
                                <h3 key={index} className="text-lg font-bold text-gray-900 mb-3 mt-6 first:mt-0">
                                  {line.replace('### ', '')}
                                </h3>
                              );
                            } else if (line.startsWith('## ')) {
                              // Sous-titres
                              return (
                                <h4 key={index} className="text-base font-semibold text-gray-800 mb-2 mt-4">
                                  {line.replace('## ', '')}
                                </h4>
                              );
                            } else if (line.startsWith('# ')) {
                              // Titres principaux
                              return (
                                <h2 key={index} className="text-xl font-bold text-gray-900 mb-3 mt-6 first:mt-0">
                                  {line.replace('# ', '')}
                                </h2>
                              );
                            } else if (line.startsWith('- ')) {
                              // Listes à puces
                              return (
                                <ul key={index} className="list-disc list-inside mb-2 ml-4">
                                  <li className="text-gray-700">{line.replace('- ', '')}</li>
                                </ul>
                              );
                            } else if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ') || line.startsWith('5. ')) {
                              // Listes numérotées
                              return (
                                <ol key={index} className="list-decimal list-inside mb-2 ml-4">
                                  <li className="text-gray-700">{line.replace(/^\d+\.\s/, '')}</li>
                                </ol>
                              );
                            } else if (line.trim() === '') {
                              // Lignes vides
                              return <div key={index} className="h-3" />;
                            } else {
                              // Texte normal
                              return (
                                <p key={index} className="text-gray-700 leading-relaxed mb-3">
                                  {line}
                                </p>
                              );
                            }
                          })}
                        </div>
                      </div>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        Transcription complète
                      </h3>
                      <Textarea
                        value={result.transcription.text}
                        readOnly
                        className="min-h-[300px] text-sm border-2 focus:border-blue-500"
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

          <TabsContent value="history" className="space-y-6">
            {history.length === 0 ? (
              <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <div className="p-4 bg-gray-100 rounded-full mb-4">
                    <History className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucun historique</h3>
                  <p className="text-gray-500 text-center max-w-md">
                    Vos résumés apparaîtront ici après avoir traité des vidéos YouTube
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Actions de l'historique */}
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Historique ({history.length})
                  </h2>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={handleExportHistory}
                      className="flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Exporter
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleClearHistory}
                      className="flex items-center gap-2 text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                      Vider
                    </Button>
                  </div>
                </div>

                {/* Liste de l'historique */}
                <div className="grid gap-4">
                  {history.map((item, index) => (
                    <Card 
                      key={item.id} 
                      className="shadow-lg border-0 bg-white/90 backdrop-blur-sm hover:shadow-xl transition-all duration-300 transform hover:scale-[1.01] animate-in slide-in-from-left-4"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <FileText className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {new Date(item.timestamp).toLocaleDateString('fr-FR', {
                                  weekday: 'long',
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </p>
                              <p className="text-sm text-gray-500">
                                {new Date(item.timestamp).toLocaleTimeString('fr-FR', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {item.language && (
                              <Badge variant="outline" className="text-xs">
                                <Globe className="h-3 w-3 mr-1" />
                                {item.language}
                              </Badge>
                            )}
                            {item.summaryLanguage && (
                              <Badge variant="outline" className="text-xs">
                                <Languages className="h-3 w-3 mr-1" />
                                {getLanguageName(item.summaryLanguage)}
                              </Badge>
                            )}
                            {item.summaryLength && (
                              <Badge variant="outline" className="text-xs">
                                <FileText className="h-3 w-3 mr-1" />
                                {getLengthName(item.summaryLength)}
                              </Badge>
                            )}
                            {item.duration && (
                              <Badge variant="outline" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {Math.round(item.duration / 60)}min
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                            <Video className="h-4 w-4 text-gray-400 flex-shrink-0" />
                            <a 
                              href={item.url} 
          target="_blank"
          rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:text-blue-800 font-mono truncate"
                            >
                              {item.url}
                            </a>
                          </div>
                          
                          <div className="bg-gradient-to-br from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-100">
                            <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                              {item.summary.length > 200 ? `${item.summary.substring(0, 200)}...` : item.summary}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {history.length > 10 && (
                  <div className="text-center">
                    <p className="text-sm text-gray-500 mb-4">
                      Affichage des {Math.min(10, history.length)} éléments les plus récents
                    </p>
                    <Button variant="outline" onClick={handleExportHistory}>
                      <Download className="h-4 w-4 mr-2" />
                      Exporter tout l'historique
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Popup de traitement - ne peut pas être fermée */}
      <Dialog open={showProcessingModal} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md border-0 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white shadow-2xl">
          <DialogHeader className="text-center">
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Traitement en cours...
            </DialogTitle>
            <DialogDescription className="text-slate-300">
              Veuillez patienter pendant que l&apos;IA traite votre vidéo
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Étapes du traitement */}
            <div className="space-y-4">
              {/* Étape 1: Téléchargement */}
              <div className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${
                processing.step === 'download' 
                  ? 'bg-blue-600/20 border border-blue-500/50' 
                  : processing.step && ['transcribe', 'summarize', 'complete'].includes(processing.step)
                  ? 'bg-green-600/20 border border-green-500/50'
                  : 'bg-slate-700/50 border border-slate-600/50'
              }`}>
                <div className={`p-2 rounded-lg ${
                  processing.step === 'download' 
                    ? 'bg-blue-600' 
                    : processing.step && ['transcribe', 'summarize', 'complete'].includes(processing.step)
                    ? 'bg-green-600'
                    : 'bg-slate-600'
                }`}>
                  {processing.step === 'download' ? (
                    <Loader2 className="h-4 w-4 text-white animate-spin" />
                  ) : processing.step && ['transcribe', 'summarize', 'complete'].includes(processing.step) ? (
                    <CheckCircle className="h-4 w-4 text-white" />
                  ) : (
                    <Download className="h-4 w-4 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">Téléchargement de l&apos;audio</p>
                  <p className="text-sm text-slate-400">Extraction de l&apos;audio de la vidéo YouTube</p>
                </div>
              </div>

              {/* Étape 2: Transcription */}
              <div className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${
                processing.step === 'transcribe' 
                  ? 'bg-blue-600/20 border border-blue-500/50' 
                  : processing.step && ['summarize', 'complete'].includes(processing.step)
                  ? 'bg-green-600/20 border border-green-500/50'
                  : 'bg-slate-700/50 border border-slate-600/50'
              }`}>
                <div className={`p-2 rounded-lg ${
                  processing.step === 'transcribe' 
                    ? 'bg-blue-600' 
                    : processing.step && ['summarize', 'complete'].includes(processing.step)
                    ? 'bg-green-600'
                    : 'bg-slate-600'
                }`}>
                  {processing.step === 'transcribe' ? (
                    <Loader2 className="h-4 w-4 text-white animate-spin" />
                  ) : processing.step && ['summarize', 'complete'].includes(processing.step) ? (
                    <CheckCircle className="h-4 w-4 text-white" />
                  ) : (
                    <FileText className="h-4 w-4 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">Transcription avec Whisper</p>
                  <p className="text-sm text-slate-400">Conversion audio vers texte avec l&apos;IA</p>
                </div>
              </div>

              {/* Étape 3: Résumé */}
              <div className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${
                processing.step === 'summarize' 
                  ? 'bg-blue-600/20 border border-blue-500/50' 
                  : processing.step === 'complete'
                  ? 'bg-green-600/20 border border-green-500/50'
                  : 'bg-slate-700/50 border border-slate-600/50'
              }`}>
                <div className={`p-2 rounded-lg ${
                  processing.step === 'summarize' 
                    ? 'bg-blue-600' 
                    : processing.step === 'complete'
                    ? 'bg-green-600'
                    : 'bg-slate-600'
                }`}>
                  {processing.step === 'summarize' ? (
                    <Loader2 className="h-4 w-4 text-white animate-spin" />
                  ) : processing.step === 'complete' ? (
                    <CheckCircle className="h-4 w-4 text-white" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium">Génération du résumé</p>
                  <p className="text-sm text-slate-400">Création du résumé intelligent avec GPT</p>
                </div>
              </div>
            </div>

            {/* Barre de progression */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300 font-medium">
                  {getStepText(processing.step)}
                </span>
                <span className="text-blue-400 font-bold">
                  {Math.round(processing.progress)}%
                </span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${processing.progress}%` }}
                />
              </div>
            </div>

            {/* Message d'information */}
            <div className="text-center p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
              <p className="text-slate-300 text-sm">
                ⚠️ Cette popup ne peut pas être fermée pendant le traitement
              </p>
              <p className="text-slate-400 text-xs mt-1">
                Veuillez patienter jusqu&apos;à la fin du processus
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}