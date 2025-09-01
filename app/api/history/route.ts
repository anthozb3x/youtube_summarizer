import { NextRequest, NextResponse } from 'next/server';

// Types pour l'historique
interface HistoryItem {
  id: string;
  url: string;
  title?: string;
  summary: string;
  transcription: string;
  timestamp: string;
  duration?: number;
  language?: string;
}

export async function GET(request: NextRequest) {
  // Pour le MVP, nous retournons un message indiquant que l'historique 
  // est géré côté client avec IndexedDB
  return NextResponse.json({
    message: 'L\'historique est géré côté client avec IndexedDB',
    instructions: 'Utilisez les fonctions JavaScript côté client pour accéder à l\'historique'
  });
}

export async function POST(request: NextRequest) {
  try {
    const historyItem: HistoryItem = await request.json();
    
    // Validation basique
    if (!historyItem.id || !historyItem.url || !historyItem.summary) {
      return NextResponse.json(
        { error: 'Données d\'historique incomplètes' },
        { status: 400 }
      );
    }

    // Pour le MVP, nous retournons simplement un succès
    // L'historique réel est géré côté client
    return NextResponse.json({
      success: true,
      message: 'Élément d\'historique reçu (géré côté client)'
    });

  } catch (error) {
    console.error('Erreur lors de la sauvegarde de l\'historique:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la sauvegarde' },
      { status: 500 }
    );
  }
}
