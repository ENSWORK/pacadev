// Lecture des deux vues d activite du carnet : chronologie et depenses.
// Aucune methode d ecriture ici. Meme porte d entree que /api/operations/missions.
import { NextResponse } from 'next/server'
import { isValidSessionToken, readGateCookie } from '@/lib/operations/gate'
import { lireChronologie, lireDepenses } from '@/lib/operations/carnet'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET(request: Request) {
  const password = process.env.OPERATIONS_TASKS_PASSWORD
  if (!password) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Cockpit verrouille : OPERATIONS_TASKS_PASSWORD absent du serveur.'] },
      { status: 503, headers: NO_STORE },
    )
  }
  if (!isValidSessionToken(readGateCookie(request.headers.get('cookie')), password)) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Session absente ou expiree : saisissez le mot de passe du cockpit.'] },
      { status: 401, headers: NO_STORE },
    )
  }
  try {
    const [chronologie, depenses] = await Promise.all([lireChronologie(), lireDepenses()])
    return NextResponse.json(
      {
        success: true,
        data: { chronologie, depenses },
        meta: { timestamp: new Date().toISOString(), source: 'carnet enswork_gov', read_only: true },
      },
      { headers: NO_STORE },
    )
  } catch (error) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Lecture du carnet impossible : ' + (error as Error).message] },
      { status: 500, headers: NO_STORE },
    )
  }
}
