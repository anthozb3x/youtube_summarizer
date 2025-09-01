// Utilitaires pour IndexedDB - Historique local
export interface HistoryItem {
  id: string;
  url: string;
  title?: string;
  summary: string;
  transcription: string;
  timestamp: string;
  duration?: number;
  language?: string;
  summaryLanguage?: string;
  summaryLength?: string;
}

const DB_NAME = 'youtube_summarizer';
const DB_VERSION = 1;
const STORE_NAME = 'history';

// Initialisation de la base de données
export function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('url', 'url', { unique: false });
      }
    };
  });
}

// Sauvegarder un élément dans l'historique
export async function saveToHistory(item: HistoryItem): Promise<void> {
  const db = await initDB();
  const transaction = db.transaction([STORE_NAME], 'readwrite');
  const store = transaction.objectStore(STORE_NAME);
  
  return new Promise((resolve, reject) => {
    const request = store.put(item);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

// Récupérer tout l'historique
export async function getHistory(): Promise<HistoryItem[]> {
  const db = await initDB();
  const transaction = db.transaction([STORE_NAME], 'readonly');
  const store = transaction.objectStore(STORE_NAME);
  const index = store.index('timestamp');
  
  return new Promise((resolve, reject) => {
    const request = index.getAll();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      // Trier par timestamp décroissant (plus récent en premier)
      const results = request.result.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      resolve(results);
    };
  });
}

// Récupérer un élément spécifique
export async function getHistoryItem(id: string): Promise<HistoryItem | undefined> {
  const db = await initDB();
  const transaction = db.transaction([STORE_NAME], 'readonly');
  const store = transaction.objectStore(STORE_NAME);
  
  return new Promise((resolve, reject) => {
    const request = store.get(id);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// Supprimer un élément de l'historique
export async function deleteFromHistory(id: string): Promise<void> {
  const db = await initDB();
  const transaction = db.transaction([STORE_NAME], 'readwrite');
  const store = transaction.objectStore(STORE_NAME);
  
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

// Vider tout l'historique
export async function clearHistory(): Promise<void> {
  const db = await initDB();
  const transaction = db.transaction([STORE_NAME], 'readwrite');
  const store = transaction.objectStore(STORE_NAME);
  
  return new Promise((resolve, reject) => {
    const request = store.clear();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

// Exporter l'historique en Markdown
export function exportHistoryToMarkdown(items: HistoryItem[]): string {
  const markdown = [
    '# Historique YouTube Summarizer',
    '',
    `Exporté le ${new Date().toLocaleDateString('fr-FR')}`,
    '',
    '---',
    ''
  ];

  items.forEach((item, index) => {
    markdown.push(`## ${index + 1}. Résumé du ${new Date(item.timestamp).toLocaleDateString('fr-FR')}`);
    markdown.push('');
    markdown.push(`**URL:** ${item.url}`);
    if (item.title) {
      markdown.push(`**Titre:** ${item.title}`);
    }
    if (item.duration) {
      markdown.push(`**Durée:** ${Math.round(item.duration / 60)} min`);
    }
    if (item.language) {
      markdown.push(`**Langue:** ${item.language}`);
    }
    markdown.push('');
    markdown.push('### Résumé');
    markdown.push('');
    markdown.push(item.summary);
    markdown.push('');
    markdown.push('### Transcription');
    markdown.push('');
    markdown.push(item.transcription);
    markdown.push('');
    markdown.push('---');
    markdown.push('');
  });

  return markdown.join('\n');
}

// Télécharger l'export Markdown
export function downloadMarkdown(content: string, filename: string = 'youtube-summarizer-export.md') {
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
