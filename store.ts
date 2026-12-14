export const MOIS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
export const ANNEES = Array.from({ length: 16 }, (_, i) => 2020 + i);
export type Equipe = { id: string; nom: string; ville: string; entraineur: string; logo: string };
export type Joueur = { id: string; nom: string; numero: number | null; poste: string; equipeId: string; photo: string };
export type Evt = { id: string; kind: 'but' | 'jaune' | 'rouge'; joueurId: string; minute: number | null };
export type Statut = 'programme' | 'brouillon' | 'valide' | 'reporte' | 'annule';
export type Match = { id: string; journee: number; dom: string; ext: string; date: string; bd: number | null; be: number | null; statut: Statut; obs: string; evts: Evt[] };
export type Ajust = { id: string; equipeId: string; points: number; motif: string };
export type Etat = { nom: string; annee: number; debut: number; fin: number; equipes: Equipe[]; joueurs: Joueur[]; matchs: Match[]; ajust: Ajust[] };
export type Ligne = { id: string; nom: string; logo: string; mj: number; v: number; n: number; d: number; bp: number; bc: number; db: number; pts: number; aj: number };

const CLE = 'fcm-donnees-v1';
export const vide: Etat = { nom: 'Championnat de Foot du CDEJ HA0917', annee: 2026, debut: 0, fin: 11, equipes: [], joueurs: [], matchs: [], ajust: [] };

export function charger(): Etat {
  try { const s = localStorage.getItem(CLE); return s ? { ...vide, ...JSON.parse(s) } : vide; } catch { return vide; }
}
export function sauver(e: Etat): boolean {
  try { localStorage.setItem(CLE, JSON.stringify(e)); return true; } catch { return false; }
}
export const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

export function classement(e: Etat): Ligne[] {
  const m = new Map<string, Ligne>();
  e.equipes.forEach(t => m.set(t.id, { id: t.id, nom: t.nom, logo: t.logo, mj: 0, v: 0, n: 0, d: 0, bp: 0, bc: 0, db: 0, pts: 0, aj: 0 }));
  const add = (id: string, p: number, c: number) => {
    const l = m.get(id); if (!l) return;
    l.mj++; l.bp += p; l.bc += c;
    if (p > c) l.v++; else if (p === c) l.n++; else l.d++;
  };
  // Seuls les matchs validés comptent.
  e.matchs.filter(x => x.statut === 'valide' && x.bd !== null && x.be !== null).forEach(x => { add(x.dom, x.bd!, x.be!); add(x.ext, x.be!, x.bd!); });
  e.ajust.forEach(a => { const l = m.get(a.equipeId); if (l) l.aj += a.points; });
  const out = Array.from(m.values());
  out.forEach(l => { l.db = l.bp - l.bc; l.pts = l.v * 3 + l.n + l.aj; });
  return out.sort((a, b) => b.pts - a.pts || b.db - a.db || b.bp - a.bp || a.nom.localeCompare(b.nom));
}

export function stats(e: Etat) {
  const but = new Map<string, number>(), jaune = new Map<string, number>(), rouge = new Map<string, number>();
  e.matchs.filter(m => m.statut === 'valide').forEach(m => m.evts.forEach(v => {
    const t = v.kind === 'but' ? but : v.kind === 'jaune' ? jaune : rouge;
    t.set(v.joueurId, (t.get(v.joueurId) ?? 0) + 1);
  }));
  const buteurs = Array.from(but.entries()).map(([id, n]) => {
    const j = e.joueurs.find(x => x.id === id);
    return { id, nom: j?.nom ?? '?', equipe: e.equipes.find(t => t.id === j?.equipeId)?.nom ?? '', n };
  }).sort((a, b) => b.n - a.n);
  return { buteurs, jaune, rouge, but };
}

export function photoVersDataUrl(file: File, max = 160): Promise<string> {
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onerror = () => ko(new Error('Lecture de l’image impossible.'));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => ko(new Error('Image invalide.'));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = r.result as string;
    };
    r.readAsDataURL(file);
  });
}
