'use client'

// Ecran de validation des missions ENSWORK. Route separee : aucun fichier
// existant du cockpit n est modifie. La porte d entree est celle du cockpit
// operations (cookie pacadev_operations) : se connecter une fois sur la page
// principale suffit.

import { useCallback, useEffect, useState } from 'react'

interface Jalon {
  numero: number
  libelle: string
  statut: string
  soumis: string | null
  commentaire: string
}

interface Evenement {
  h: string
  type: string
  details: string
}

interface Mission {
  mission_id: string
  titre: string
  statut: string
  type: string
  client: string
  dernier_etat: string
  livrable: string
  executeur: string
  quand: string
  priorite: number
  jalons: Jalon[]
  derniers: Evenement[]
}

const LIBELLE_STATUT: Record<string, string> = {
  en_attente_dirigeant: 'Attend ta decision',
  en_cours: 'En cours',
  arretee: 'Arretee',
  terminee: 'Terminee',
}

const CLASSE_STATUT: Record<string, string> = {
  en_attente_dirigeant: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
  en_cours: 'border-sky-500/50 bg-sky-500/10 text-sky-300',
  arretee: 'border-red-500/50 bg-red-500/10 text-red-300',
  terminee: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300',
}

function avancement(dernierEtat: string): { rang: number; total: number } | null {
  const trouve = dernierEtat.match(/(\d+)\s*\/\s*(\d+)/)
  if (!trouve) return null
  const rang = Number(trouve[1])
  const total = Number(trouve[2])
  if (!total || rang > total) return null
  return { rang, total }
}

export default function PageMissions() {
  const [missions, setMissions] = useState<Mission[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [verrou, setVerrou] = useState(false)
  const [chargement, setChargement] = useState(true)
  const [lu, setLu] = useState<string>('')
  const [commentaires, setCommentaires] = useState<Record<string, string>>({})
  const [enVol, setEnVol] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const charger = useCallback(async () => {
    try {
      const reponse = await fetch('/api/operations/missions', { cache: 'no-store' })
      if (reponse.status === 401 || reponse.status === 503) {
        setVerrou(true)
        setErreur(null)
        return
      }
      const corps = await reponse.json()
      if (!corps.success) {
        setErreur((corps.errors || ['Erreur inconnue'])[0])
        return
      }
      setVerrou(false)
      setErreur(null)
      setMissions(corps.data.missions as Mission[])
      setLu(new Date().toLocaleTimeString('fr-FR'))
    } catch (e) {
      setErreur('Le cockpit ne repond pas : ' + (e as Error).message)
    } finally {
      setChargement(false)
    }
  }, [])

  useEffect(() => {
    charger()
    const minuteur = setInterval(charger, 15000)
    return () => clearInterval(minuteur)
  }, [charger])

  async function decider(mission: string, numero: number, approuve: boolean) {
    const cle = mission + '#' + numero
    const commentaire = (commentaires[cle] || '').trim()
    if (!approuve && commentaire.length === 0) {
      setMessage('Un refus exige un motif : ecris le commentaire avant de refuser.')
      return
    }
    setEnVol(cle)
    setMessage(null)
    try {
      const reponse = await fetch('/api/operations/missions/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mission, numero, approuve, commentaire }),
      })
      const corps = await reponse.json()
      if (!corps.success) {
        setMessage((corps.errors || ['Echec de la decision'])[0])
      } else {
        setMessage(
          'Jalon ' + numero + ' de ' + mission + ' ' + corps.data.statut +
          '. L orchestrateur relit le carnet et reprend la mission.',
        )
        setCommentaires((etat) => ({ ...etat, [cle]: '' }))
      }
      await charger()
    } catch (e) {
      setMessage('Envoi impossible : ' + (e as Error).message)
    } finally {
      setEnVol(null)
    }
  }

  const enAttente = missions.filter((m) => m.statut === 'en_attente_dirigeant')

  if (chargement) {
    return <main className="min-h-screen bg-neutral-950 p-8 text-neutral-300">Lecture du carnet...</main>
  }

  if (verrou) {
    return (
      <main className="min-h-screen bg-neutral-950 p-8 text-neutral-300">
        <h1 className="mb-3 text-xl font-semibold text-neutral-100">Validation des missions</h1>
        <p className="max-w-xl text-sm leading-relaxed">
          Session absente ou expiree. Ouvre le cockpit principal, saisis le mot de passe,
          puis reviens sur cette page : la session est partagee.
        </p>
        <a href="/" className="mt-4 inline-block rounded border border-neutral-700 px-3 py-1.5 text-sm hover:bg-neutral-800">
          Aller au cockpit
        </a>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-neutral-950 p-6 text-neutral-300">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-100">Validation des missions</h1>
          <p className="text-xs text-neutral-500">
            Carnet enswork_gov · {missions.length} mission(s) · lu a {lu} · rafraichi toutes les 15 s
          </p>
          <a href="/missions/activite" className="mt-1 inline-block text-xs text-sky-400 hover:text-sky-300">Voir la chronologie et les depenses</a>
        </div>
        {enAttente.length > 0 ? (
          <span className="rounded-full border border-amber-500/50 bg-amber-500/10 px-3 py-1 text-sm text-amber-300">
            {enAttente.length} decision(s) en attente
          </span>
        ) : (
          <span className="rounded-full border border-neutral-700 px-3 py-1 text-sm text-neutral-400">
            Aucune decision en attente
          </span>
        )}
      </header>

      {erreur && (
        <p className="mb-4 rounded border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-300">{erreur}</p>
      )}
      {message && (
        <p className="mb-4 rounded border border-sky-500/50 bg-sky-500/10 p-3 text-sm text-sky-200">{message}</p>
      )}

      <ul className="space-y-3">
        {missions.map((m) => {
          const pas = avancement(m.dernier_etat)
          const attente = m.jalons.filter((j) => j.statut === 'en_attente')
          return (
            <li
              key={m.mission_id}
              className={
                'rounded-lg border p-4 ' +
                (m.statut === 'en_attente_dirigeant'
                  ? 'border-amber-500/40 bg-amber-500/5'
                  : 'border-neutral-800 bg-neutral-900/40')
              }
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-medium text-neutral-100">
                  <span className="mr-2 font-mono text-sm text-neutral-400">{m.mission_id}</span>
                  {m.titre}
                </h2>
                <span className={'rounded border px-2 py-0.5 text-xs ' + (CLASSE_STATUT[m.statut] || 'border-neutral-700 text-neutral-400')}>
                  {LIBELLE_STATUT[m.statut] || m.statut}
                </span>
              </div>

              <p className="mt-1 text-xs text-neutral-500">
                {[m.type, m.client, m.executeur].filter(Boolean).join(' · ')} · maj {m.quand}
              </p>

              {pas && (
                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded bg-neutral-800">
                    <div className="h-full bg-sky-500" style={{ width: Math.round((pas.rang / pas.total) * 100) + '%' }} />
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">etape {pas.rang} / {pas.total}</p>
                </div>
              )}
              {!pas && m.dernier_etat && <p className="mt-2 text-sm text-neutral-400">{m.dernier_etat}</p>}

              {attente.map((j) => {
                const cle = m.mission_id + '#' + j.numero
                return (
                  <div key={j.numero} className="mt-4 rounded border border-amber-500/40 bg-neutral-950/60 p-3">
                    <p className="text-sm text-amber-200">
                      Jalon {j.numero} — {j.libelle}
                    </p>
                    {j.soumis && <p className="text-xs text-neutral-500">soumis le {j.soumis}</p>}
                    <textarea
                      value={commentaires[cle] || ''}
                      onChange={(e) => setCommentaires((etat) => ({ ...etat, [cle]: e.target.value }))}
                      placeholder="Commentaire (obligatoire pour un refus)"
                      rows={2}
                      className="mt-2 w-full rounded border border-neutral-700 bg-neutral-900 p-2 text-sm text-neutral-200 placeholder:text-neutral-600"
                    />
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={enVol === cle}
                        onClick={() => decider(m.mission_id, j.numero, true)}
                        className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {enVol === cle ? 'Envoi...' : 'Approuver'}
                      </button>
                      <button
                        type="button"
                        disabled={enVol === cle}
                        onClick={() => decider(m.mission_id, j.numero, false)}
                        className="rounded border border-red-500/60 px-3 py-1.5 text-sm font-medium text-red-300 disabled:opacity-50"
                      >
                        Refuser
                      </button>
                    </div>
                  </div>
                )
              })}

              {m.derniers.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs text-neutral-500">
                    Derniers evenements ({m.derniers.length})
                  </summary>
                  <ul className="mt-2 space-y-1">
                    {m.derniers.map((e, i) => (
                      <li key={i} className="text-xs text-neutral-400">
                        <span className="font-mono text-neutral-600">{e.h}</span>{' '}
                        <span className="text-neutral-300">{e.type}</span>{' '}
                        {e.details && <span className="text-neutral-500">— {e.details}</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {m.livrable && <p className="mt-2 text-xs text-neutral-500">Livrable : {m.livrable}</p>}
            </li>
          )
        })}
      </ul>
    </main>
  )
}
