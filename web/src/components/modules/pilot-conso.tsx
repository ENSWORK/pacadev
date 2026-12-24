'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type Totaux = {
  sessions: number
  entree: number
  sortie: number
  raisonnement: number
  cache_lu: number
  cache_ecrit: number
  total: number
  cout: number
  part_cache: number
}

type LigneModele = {
  modele: string
  fournisseur: string
  sessions: number
  entree: number
  sortie: number
  cache_lu: number
  total: number
  cout: number
}

type LigneAgent = { agent: string; sessions: number; total: number }
type LigneJour = { jour: string; sessions: number; total: number }
type LigneSession = {
  jour: string
  modele: string
  agent: string
  entree: number
  sortie: number
  cache_lu: number
  total: number
  cout: number
}

type Conso = {
  totaux: Totaux
  par_modele: LigneModele[]
  par_agent: LigneAgent[]
  par_jour: LigneJour[]
  sessions: LigneSession[]
  base: { fichier: string; taille_mo: number }
  erreur?: string
}

function nb(n: number): string {
  return Math.round(n || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

function court(n: number): string {
  if (!n) return '0'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + ' M'
  if (n >= 1_000) return Math.round(n / 1_000) + ' k'
  return String(n)
}

export function PilotConsoModule() {
  const [data, setData] = useState<Conso | null>(null)
  const [etat, setEtat] = useState<'charge' | 'pret' | 'refus' | 'panne'>('charge')
  const [maj, setMaj] = useState('')

  const charger = useCallback(async () => {
    try {
      const r = await fetch('/api/operations/conso', { cache: 'no-store' })
      if (r.status === 401 || r.status === 503) {
        setEtat('refus')
        return
      }
      if (!r.ok) {
        setEtat('panne')
        return
      }
      const brut = await r.json()
      const j = (brut && typeof brut === 'object' && 'data' in brut
        ? brut.data
        : brut) as Conso
      if (!j || !j.totaux) {
        setEtat('panne')
        return
      }
      setData(j)
      setEtat('pret')
      setMaj(new Date().toLocaleTimeString('fr-FR'))
    } catch {
      setEtat('panne')
    }
  }, [])

  useEffect(() => {
    charger()
    const t = setInterval(charger, 60000)
    return () => clearInterval(t)
  }, [charger])

  if (etat === 'charge') {
    return <section className="p-6 text-muted-foreground">Lecture des compteurs OpenCode…</section>
  }

  if (etat === 'refus') {
    return (
      <section className="p-6">
        <Card>
          <CardHeader>
            <CardTitle>Accès refusé</CardTitle>
            <CardDescription>
              Cette vue demande la même ouverture de session que les Tâches Odoo.
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    )
  }

  if (etat === 'panne' || !data || data.erreur) {
    return (
      <section className="p-6">
        <Card>
          <CardHeader>
            <CardTitle>Compteurs indisponibles</CardTitle>
            <CardDescription>
              {data?.erreur ?? 'La base des sessions OpenCode n’a pas répondu.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    )
  }

  const t = data.totaux
  const maxJour = Math.max(1, ...data.par_jour.map((j) => j.total))

  const tuiles = [
    { titre: 'Jetons consommés', valeur: court(t.total), detail: nb(t.total) + ' au total' },
    {
      titre: 'Part du cache relu',
      valeur: t.part_cache + ' %',
      detail: nb(t.cache_lu) + ' jetons relus',
    },
    { titre: 'Sessions', valeur: nb(t.sessions), detail: 'depuis la création de la base' },
    {
      titre: 'Coût cumulé',
      valeur: t.cout === 0 ? '0' : t.cout.toFixed(4),
      detail: t.cout === 0 ? 'quotas gratuits' : 'facturé par les fournisseurs',
    },
  ]

  return (
    <section className="space-y-6 p-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Consommation OpenCode</h2>
        <p className="text-sm text-muted-foreground">
          Compteurs réels lus dans la base des sessions, en lecture seule. Ni titre, ni contenu de
          session : seulement des chiffres.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tuiles.map((x) => (
          <Card key={x.titre}>
            <CardHeader className="pb-2">
              <CardDescription>{x.titre}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{x.valeur}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{x.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Détail des jetons</CardTitle>
          <CardDescription>Ce qui compose le total.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { l: 'Entrée', v: t.entree },
              { l: 'Sortie', v: t.sortie },
              { l: 'Raisonnement', v: t.raisonnement },
              { l: 'Cache relu', v: t.cache_lu },
              { l: 'Cache écrit', v: t.cache_ecrit },
            ].map((x) => (
              <div key={x.l} className="rounded-md border border-border bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">{x.l}</p>
                <p className="text-sm font-medium tabular-nums text-foreground">{nb(x.v)}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Par modèle</CardTitle>
          <CardDescription>Qui consomme, et combien.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Modèle</TableHead>
                <TableHead>Fournisseur</TableHead>
                <TableHead className="text-right">Sessions</TableHead>
                <TableHead className="text-right">Entrée</TableHead>
                <TableHead className="text-right">Sortie</TableHead>
                <TableHead className="text-right">Cache relu</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Coût</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.par_modele.map((m) => (
                <TableRow key={m.modele}>
                  <TableCell className="font-medium">{m.modele}</TableCell>
                  <TableCell>
                    {m.fournisseur ? (
                      <Badge variant="outline">{m.fournisseur}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{m.sessions}</TableCell>
                  <TableCell className="text-right tabular-nums">{nb(m.entree)}</TableCell>
                  <TableCell className="text-right tabular-nums">{nb(m.sortie)}</TableCell>
                  <TableCell className="text-right tabular-nums">{nb(m.cache_lu)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {nb(m.total)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {m.cout === 0 ? '0' : m.cout.toFixed(4)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Par agent</CardTitle>
            <CardDescription>Quel agent porte la charge.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead className="text-right">Sessions</TableHead>
                  <TableHead className="text-right">Jetons</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.par_agent.map((a) => (
                  <TableRow key={a.agent}>
                    <TableCell className="font-medium">{a.agent}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.sessions}</TableCell>
                    <TableCell className="text-right tabular-nums">{nb(a.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Jour après jour</CardTitle>
            <CardDescription>Les 14 derniers jours d’activité enregistrés.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.par_jour.slice(-14).map((j) => (
              <div key={j.jour} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs tabular-nums text-muted-foreground">
                  {j.jour}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: Math.max(2, (100 * j.total) / maxJour) + '%' }}
                  />
                </div>
                <span className="w-16 shrink-0 text-right text-xs tabular-nums text-foreground">
                  {court(j.total)}
                </span>
              </div>
            ))}
            {data.par_jour.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune date enregistrée.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Les sessions les plus lourdes</CardTitle>
          <CardDescription>
            Classées par jetons consommés. Le titre des sessions n’est volontairement pas lu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jour</TableHead>
                <TableHead>Modèle</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Entrée</TableHead>
                <TableHead className="text-right">Sortie</TableHead>
                <TableHead className="text-right">Cache relu</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.sessions.slice(0, 15).map((s, i) => (
                <TableRow key={i}>
                  <TableCell className="tabular-nums text-muted-foreground">
                    {s.jour || '—'}
                  </TableCell>
                  <TableCell className="font-medium">{s.modele}</TableCell>
                  <TableCell>{s.agent}</TableCell>
                  <TableCell className="text-right tabular-nums">{nb(s.entree)}</TableCell>
                  <TableCell className="text-right tabular-nums">{nb(s.sortie)}</TableCell>
                  <TableCell className="text-right tabular-nums">{nb(s.cache_lu)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {nb(s.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Source : {data.base.fichier} ({data.base.taille_mo} Mo), ouvert en lecture seule
        {maj ? ' — relevé de ' + maj : ''}. Rafraîchi toutes les 60 secondes.
      </p>
    </section>
  )
}
