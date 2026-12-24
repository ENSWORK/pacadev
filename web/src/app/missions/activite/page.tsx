'use client'

// Deux vues de lecture sur le carnet enswork_gov : la chronologie du travail
// et les depenses en jetons par role. Aucune ecriture, aucun bouton d action.
// Route separee : aucun fichier existant du cockpit n est modifie, hors le
// lien ajoute en tete de /missions. Porte d entree : la session du cockpit
// operations (cookie pacadev_operations), partagee avec /missions.

import { useCallback, useEffect, useMemo, useState } from 'react'

interface LigneChronologie {
  event_id: number
  ts: number
  jour: string
  heure: string
  mission_id: string
  titre: string
  acteur: string
  type: string
  details: string
  ecart_s: number
}

interface DepenseRole {
  role: string
  modeles: string
  etapes: number
  entree: number
  sortie: number
  total: number
}

interface DepenseMission {
  mission_id: string
  titre: string
  etapes: number
  total: number
}

interface DepenseEtape {
  ts: number
  quand: string
  mission_id: string
  etape: string
  role: string
  modele: string
  entree: number
  sortie: number
  total: number
}

interface Depenses {
  par_role: DepenseRole[]
  par_mission: DepenseMission[]
  detail: DepenseEtape[]
  totaux: { etapes: number; entree: number; sortie: number; total: number }
}

const DEPENSES_VIDES: Depenses = {
  par_role: [],
  par_mission: [],
  detail: [],
  totaux: { etapes: 0, entree: 0, sortie: 0, total: 0 },
}

function duree(s: number): string {
  if (!s || s < 1) return ''
  if (s < 60) return s + ' s'
  if (s < 3600) return Math.round(s / 60) + ' min'
  if (s < 86400) return Math.floor(s / 3600) + ' h ' + Math.round((s % 3600) / 60) + ' min'
  return Math.floor(s / 86400) + ' j ' + Math.floor((s % 86400) / 3600) + ' h'
}

function nombre(n: number): string {
  return Number(n || 0).toLocaleString('fr-FR')
}

// Un acteur garde la meme couleur d un bout a l autre de l ecran.
const COULEURS = [
  'border-sky-500/40 bg-sky-500/10 text-sky-300',
  'border-violet-500/40 bg-violet-500/10 text-violet-300',
  'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  'border-amber-500/40 bg-amber-500/10 text-amber-300',
  'border-rose-500/40 bg-rose-500/10 text-rose-300',
  'border-teal-500/40 bg-teal-500/10 text-teal-300',
]

function couleurActeur(acteur: string): string {
  let somme = 0
  for (let i = 0; i < acteur.length; i += 1) somme += acteur.charCodeAt(i)
  return COULEURS[somme % COULEURS.length]
}

// Une attente longue doit sauter aux yeux : c est la que la mission a dormi.
function classeAttente(s: number): string {
  if (s >= 3600) return 'border-amber-500/50 bg-amber-500/10 text-amber-300'
  if (s >= 300) return 'border-neutral-700 bg-neutral-800/60 text-neutral-400'
  return 'border-neutral-800 text-neutral-600'
}

export default function PageActivite() {
  const [onglet, setOnglet] = useState<'chrono' | 'depenses'>('chrono')
  const [lignes, setLignes] = useState<LigneChronologie[]>([])
  const [depenses, setDepenses] = useState<Depenses>(DEPENSES_VIDES)
  const [erreur, setErreur] = useState<string | null>(null)
  const [verrou, setVerrou] = useState(false)
  const [chargement, setChargement] = useState(true)
  const [lu, setLu] = useState<string>('')
  const [filtreMission, setFiltreMission] = useState('')
  const [filtreActeur, setFiltreActeur] = useState('')

  const charger = useCallback(async () => {
    try {
      const reponse = await fetch('/api/operations/missions/activite', { cache: 'no-store' })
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
      setLignes(corps.data.chronologie as LigneChronologie[])
      setDepenses((corps.data.depenses as Depenses) || DEPENSES_VIDES)
      setLu(new Date().toLocaleTimeString('fr-FR'))
    } catch (e) {
      setErreur('Le cockpit ne repond pas : ' + (e as Error).message)
    } finally {
      setChargement(false)
    }
  }, [])

  useEffect(() => {
    charger()
    const minuteur = setInterval(charger, 30000)
    return () => clearInterval(minuteur)
  }, [charger])

  const missionsConnues = useMemo(() => {
    const vues = new Map<string, string>()
    lignes.forEach((l) => vues.set(l.mission_id, l.titre))
    return Array.from(vues.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [lignes])

  const acteursConnus = useMemo(
    () => Array.from(new Set(lignes.map((l) => l.acteur).filter(Boolean))).sort(),
    [lignes],
  )

  const retenues = useMemo(
    () =>
      lignes.filter(
        (l) =>
          (!filtreMission || l.mission_id === filtreMission) &&
          (!filtreActeur || l.acteur === filtreActeur),
      ),
    [lignes, filtreMission, filtreActeur],
  )

  const parJour = useMemo(() => {
    const groupes: { jour: string; lignes: LigneChronologie[] }[] = []
    retenues.forEach((l) => {
      const dernier = groupes[groupes.length - 1]
      if (dernier && dernier.jour === l.jour) dernier.lignes.push(l)
      else groupes.push({ jour: l.jour, lignes: [l] })
    })
    return groupes
  }, [retenues])

  const plusLongueAttente = useMemo(
    () => retenues.reduce((max, l) => (l.ecart_s > max ? l.ecart_s : max), 0),
    [retenues],
  )

  if (chargement) {
    return <main className="min-h-screen bg-neutral-950 p-8 text-neutral-300">Lecture du carnet...</main>
  }

  if (verrou) {
    return (
      <main className="min-h-screen bg-neutral-950 p-8 text-neutral-300">
        <h1 className="mb-3 text-xl font-semibold text-neutral-100">Chronologie et depenses</h1>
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

  const maxRole = depenses.par_role.reduce((max, r) => (r.total > max ? r.total : max), 0)
  const maxMission = depenses.par_mission.reduce((max, m) => (m.total > max ? m.total : max), 0)

  return (
    <main className="min-h-screen bg-neutral-950 p-6 text-neutral-300">
      <header className="mb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-neutral-100">Chronologie et depenses</h1>
            <p className="text-xs text-neutral-500">
              Carnet enswork_gov | lecture seule | lu a {lu} | rafraichi toutes les 30 s
            </p>
          </div>
          <a
            href="/missions"
            className="rounded border border-neutral-700 px-3 py-1.5 text-sm text-neutral-300 hover:bg-neutral-800"
          >
            Retour a la validation des missions
          </a>
        </div>

        <nav className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setOnglet('chrono')}
            className={
              'rounded px-3 py-1.5 text-sm ' +
              (onglet === 'chrono'
                ? 'bg-neutral-100 font-medium text-neutral-900'
                : 'border border-neutral-700 text-neutral-400 hover:bg-neutral-800')
            }
          >
            Chronologie du travail ({lignes.length})
          </button>
          <button
            type="button"
            onClick={() => setOnglet('depenses')}
            className={
              'rounded px-3 py-1.5 text-sm ' +
              (onglet === 'depenses'
                ? 'bg-neutral-100 font-medium text-neutral-900'
                : 'border border-neutral-700 text-neutral-400 hover:bg-neutral-800')
            }
          >
            Depenses par role ({nombre(depenses.totaux.total)} jetons)
          </button>
        </nav>
      </header>

      {erreur && (
        <p className="mb-4 rounded border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-300">{erreur}</p>
      )}

      {onglet === 'chrono' && (
        <section>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select
              value={filtreMission}
              onChange={(e) => setFiltreMission(e.target.value)}
              className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-200"
            >
              <option value="">Toutes les missions</option>
              {missionsConnues.map(([id, titre]) => (
                <option key={id} value={id}>
                  {id} - {titre}
                </option>
              ))}
            </select>
            <select
              value={filtreActeur}
              onChange={(e) => setFiltreActeur(e.target.value)}
              className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-200"
            >
              <option value="">Tous les acteurs</option>
              {acteursConnus.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <span className="text-xs text-neutral-500">
              {retenues.length} evenement(s)
              {plusLongueAttente >= 300 && ' | plus longue attente : ' + duree(plusLongueAttente)}
            </span>
          </div>

          {retenues.length === 0 && (
            <p className="rounded border border-neutral-800 bg-neutral-900/40 p-4 text-sm text-neutral-400">
              Aucun evenement pour ce filtre.
            </p>
          )}

          {parJour.map((groupe) => (
            <div key={groupe.jour} className="mb-6">
              <h2 className="sticky top-0 z-10 mb-2 bg-neutral-950/95 py-1 text-sm font-medium text-neutral-400">
                {groupe.jour}
                <span className="ml-2 text-xs font-normal text-neutral-600">
                  {groupe.lignes.length} evenement(s)
                </span>
              </h2>
              <ol className="space-y-1 border-l border-neutral-800 pl-4">
                {groupe.lignes.map((l) => (
                  <li key={l.event_id} className="relative rounded py-1.5 hover:bg-neutral-900/50">
                    <span className="absolute -left-[21px] top-3 h-2 w-2 rounded-full bg-neutral-700" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-neutral-500">{l.heure}</span>
                      <span className={'rounded border px-1.5 py-0.5 text-xs ' + couleurActeur(l.acteur)}>
                        {l.acteur || 'inconnu'}
                      </span>
                      <span className="text-sm text-neutral-200">{l.type}</span>
                      <span className="font-mono text-xs text-neutral-600">{l.mission_id}</span>
                      {l.ecart_s >= 300 && (
                        <span className={'rounded border px-1.5 py-0.5 text-xs ' + classeAttente(l.ecart_s)}>
                          apres {duree(l.ecart_s)} d attente
                        </span>
                      )}
                    </div>
                    {l.details && <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">{l.details}</p>}
                  </li>
                ))}
              </ol>
            </div>
          ))}

          {lignes.length >= 300 && (
            <p className="text-xs text-neutral-600">300 derniers evenements affiches.</p>
          )}
        </section>
      )}

      {onglet === 'depenses' && (
        <section>
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Jetons au total', nombre(depenses.totaux.total)],
              ['Entree (lecture)', nombre(depenses.totaux.entree)],
              ['Sortie (ecriture)', nombre(depenses.totaux.sortie)],
              ['Etapes mesurees', nombre(depenses.totaux.etapes)],
            ].map(([titre, valeur]) => (
              <div key={titre} className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3">
                <p className="text-xs text-neutral-500">{titre}</p>
                <p className="mt-1 text-xl font-semibold text-neutral-100">{valeur}</p>
              </div>
            ))}
          </div>

          <p className="mb-5 rounded border border-neutral-800 bg-neutral-900/40 p-3 text-xs leading-relaxed text-neutral-500">
            Compte uniquement les etapes dont l orchestrateur a inscrit les jetons dans le carnet
            (evenements <span className="font-mono">etape_terminee</span>). Les missions anterieures a
            cette inscription, et le travail fait hors orchestrateur, ne sont pas comptes : ce tableau
            ne pretend pas etre une facture.
          </p>

          <h2 className="mb-2 text-sm font-medium text-neutral-300">Par role</h2>
          {depenses.par_role.length === 0 ? (
            <p className="mb-6 rounded border border-neutral-800 bg-neutral-900/40 p-4 text-sm text-neutral-400">
              Aucune etape chiffree pour l instant. La prochaine mission lancee par l orchestrateur
              remplira ce tableau toute seule.
            </p>
          ) : (
            <ul className="mb-6 space-y-2">
              {depenses.par_role.map((r) => (
                <li key={r.role} className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className={'rounded border px-2 py-0.5 text-sm ' + couleurActeur(r.role)}>{r.role}</span>
                    <span className="text-sm text-neutral-200">
                      {nombre(r.total)} jetons
                      <span className="ml-2 text-xs text-neutral-500">
                        {nombre(r.entree)} entree + {nombre(r.sortie)} sortie | {r.etapes} etape(s)
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-neutral-800">
                    <div
                      className="h-full bg-sky-500"
                      style={{ width: (maxRole ? Math.round((r.total / maxRole) * 100) : 0) + '%' }}
                    />
                  </div>
                  <p className="mt-1 font-mono text-xs text-neutral-600">{r.modeles}</p>
                </li>
              ))}
            </ul>
          )}

          {depenses.par_mission.length > 0 && (
            <>
              <h2 className="mb-2 text-sm font-medium text-neutral-300">Par mission</h2>
              <ul className="mb-6 space-y-2">
                {depenses.par_mission.map((m) => (
                  <li key={m.mission_id} className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm text-neutral-200">
                        <span className="mr-2 font-mono text-xs text-neutral-500">{m.mission_id}</span>
                        {m.titre}
                      </span>
                      <span className="text-sm text-neutral-200">
                        {nombre(m.total)} jetons
                        <span className="ml-2 text-xs text-neutral-500">{m.etapes} etape(s)</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-neutral-800">
                      <div
                        className="h-full bg-violet-500"
                        style={{ width: (maxMission ? Math.round((m.total / maxMission) * 100) : 0) + '%' }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          {depenses.detail.length > 0 && (
            <>
              <h2 className="mb-2 text-sm font-medium text-neutral-300">Detail, etape par etape</h2>
              <div className="overflow-x-auto rounded-lg border border-neutral-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-900/60 text-neutral-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">Quand</th>
                      <th className="px-3 py-2 font-medium">Mission</th>
                      <th className="px-3 py-2 font-medium">Etape</th>
                      <th className="px-3 py-2 font-medium">Role</th>
                      <th className="px-3 py-2 font-medium">Modele</th>
                      <th className="px-3 py-2 text-right font-medium">Entree</th>
                      <th className="px-3 py-2 text-right font-medium">Sortie</th>
                      <th className="px-3 py-2 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {depenses.detail.map((d) => (
                      <tr key={d.ts + d.etape + d.mission_id} className="border-t border-neutral-800">
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-neutral-500">{d.quand}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-neutral-500">{d.mission_id}</td>
                        <td className="px-3 py-2 text-neutral-300">{d.etape}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-neutral-300">{d.role}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-neutral-600">{d.modele}</td>
                        <td className="px-3 py-2 text-right text-neutral-400">{nombre(d.entree)}</td>
                        <td className="px-3 py-2 text-right text-neutral-400">{nombre(d.sortie)}</td>
                        <td className="px-3 py-2 text-right font-medium text-neutral-100">{nombre(d.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </main>
  )
}
