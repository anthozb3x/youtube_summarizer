import { NextRequest, NextResponse } from 'next/server';

// Simple rate limiting en mémoire (pour la démo)
// En production, utilisez Redis ou une autre solution persistante
const rateLimitMap = new Map<string, { count: number; lastReset: number }>();

const RATE_LIMIT_REQUESTS = 10; // 10 requêtes
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // par heure

function getRateLimitKey(request: NextRequest): string {
  // Utilise l'IP et l'User-Agent pour identifier l'utilisateur
  const xff = request.headers.get('x-forwarded-for') || '';
  const forwarded = request.headers.get('forwarded') || '';
  const xRealIp = request.headers.get('x-real-ip') || '';
  const ipFromXff = xff.split(',')[0]?.trim();
  const ipFromForwarded = forwarded
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.toLowerCase().startsWith('for='))?.split('=')[1]
    ?.replace(/"/g, '');
  const ip = ipFromXff || xRealIp || ipFromForwarded || 'anonymous';
  const userAgent = request.headers.get('user-agent') || 'unknown';
  return `${ip}-${userAgent}`;
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(key);

  if (!userLimit) {
    rateLimitMap.set(key, { count: 1, lastReset: now });
    return false;
  }

  // Reset si la fenêtre de temps est écoulée
  if (now - userLimit.lastReset > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(key, { count: 1, lastReset: now });
    return false;
  }

  // Vérifier la limite
  if (userLimit.count >= RATE_LIMIT_REQUESTS) {
    return true;
  }

  // Incrémenter le compteur
  userLimit.count++;
  return false;
}

export function middleware(request: NextRequest) {
  // Appliquer le rate limiting uniquement sur les routes API sensibles
  if (request.nextUrl.pathname === '/api/ingest' && request.method === 'POST') {
    const rateLimitKey = getRateLimitKey(request);
    
    if (isRateLimited(rateLimitKey)) {
      return NextResponse.json(
        { 
          error: 'Trop de requêtes. Veuillez réessayer dans une heure.',
          code: 'RATE_LIMITED'
        },
        { status: 429 }
      );
    }
  }

  // Vérification de la méthode pour les routes API
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // Ajouter des headers de sécurité
    const response = NextResponse.next();
    
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/:path*'
  ]
};
