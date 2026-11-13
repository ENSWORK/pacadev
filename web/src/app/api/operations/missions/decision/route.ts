// SEULE route d ecriture du cockpit missions. Le cockpit operations reste en
// lecture seule stricte : aucune methode d ecriture ne lui est ajoutee.
import { NextResponse } from 'next/server'
import { isValidSessionToken, readGateCookie } from '@/lib/operations/gate'
import { ecrireDecision } from '@/lib/operations/carnet'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function POST(request: Request) {
  const password = process.env.OPERATIONS_TASKS_PASSWORD
  if (!password) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Cockpit verrouille : OPERATIONS_TASKS_PASSWORD absent du serveur.'] },
      { status: 503, headers: NO_STORE },
    )
  }
  if (!isValidSessionToken(readGateCookie(request.headers.get('cookie')), password)) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Session absente ou expiree.'] },
      { status: 401, headers: NO_STORE },
    )
  }

  let corps: { mission?: unknown; numero?: unknown; approuve?: unknown; commentaire?: unknown }
  try {
    corps = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, data: null, errors: ['Corps JSON illisible.'] },
      { status: 400, headers: NO_STORE },
    )
  }

  const mission = typeof corps.mission === 'string' ? corps.mission.trim() : ''
  const numero = Number(corps.numero)
  const approuve = corps.approuve === true
  const refuse = corps.approuve === false
  const commentaire = typeof corps.commentaire === 'string' ? corps.commentaire.slice(0, 1000).trim() : ''

  if (!mission || !Number.isInteger(numero) || (!approuve && !refuse)) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Champs attendus : mission (texte), numero (entier), approuve (booleen).'] },
      { status: 400, headers: NO_STORE },
    )
  }
  if (refuse && commentaire.length === 0) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Un refus exige un motif : le commentaire est obligatoire.'] },
      { status: 400, headers: NO_STORE },
    )
  }

  try {
    const ecrit = await ecrireDecision(mission, numero, approuve, commentaire, 'dirigeant (cockpit)')
    if (!ecrit) {
      return NextResponse.json(
        { success: false, data: null, errors: ['Jalon deja decide ou inexistant : aucune ecriture effectuee.'] },
        { status: 409, headers: NO_STORE },
      )
    }
    return NextResponse.json(
      {
        success: true,
        data: { mission, numero, statut: approuve ? 'approuve' : 'refuse' },
        meta: {
          timestamp: new Date().toISOString(),
          reprise: 'l orchestrateur relit le carnet et reprend la mission',
        },
      },
      { headers: NO_STORE },
    )
  } catch (error) {
    return NextResponse.json(
      { success: false, data: null, errors: ['Ecriture impossible : ' + (error as Error).message] },
      { status: 500, headers: NO_STORE },
    )
  }
}
