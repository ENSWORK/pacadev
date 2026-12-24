// Etat des outils ENSWORK. Lecture seule. Meme porte que /api/operations/missions.
import { NextResponse } from 'next/server'
import { isValidSessionToken, readGateCookie } from '@/lib/operations/gate'
import { lireOutils } from '@/lib/operations/outils'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET(request: Request) {
  const password = process.env.OPERATIONS_TASKS_PASSWORD
  if (!password) {
    return NextResponse.json({ success: false, data: null, errors: ['Cockpit verrouille : mot de passe absent du serveur.'] }, { status: 503, headers: NO_STORE })
  }
  if (!isValidSessionToken(readGateCookie(request.headers.get('cookie')), password)) {
    return NextResponse.json({ success: false, data: null, errors: ['Session absente ou expiree.'] }, { status: 401, headers: NO_STORE })
  }
  try {
    const data = await lireOutils()
    return NextResponse.json({ success: true, data, meta: { timestamp: new Date().toISOString(), read_only: true } }, { headers: NO_STORE })
  } catch (error) {
    return NextResponse.json({ success: false, data: null, errors: ['Lecture impossible : ' + (error as Error).message] }, { status: 500, headers: NO_STORE })
  }
}
