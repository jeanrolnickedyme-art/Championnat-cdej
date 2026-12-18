'use client';
import { useEffect, useRef, useState } from 'react';
import { ANNEES, Etat, Evt, MOIS, Match, Statut, charger, classement, photoVersDataUrl, sauver, stats, uid, vide } from '@/lib/store';

type Onglet = 'accueil' | 'equipes' | 'joueurs' | 'matchs' | 'classement' | 'sanctions' | 'sauvegarde';
const MENU: [Onglet, string][] = [['accueil', 'Accueil'], ['equipes', 'Équipes'], ['joueurs', 'Joueurs'], ['matchs', 'Matchs'], ['classement', 'Classement'], ['sanctions', 'Sanctions'], ['sauvegarde', 'Sauvegarde']];
const POSTES = ['Gardien', 'Défenseur', 'Milieu', 'Attaquant'];
const ETAT: Record<Statut, string> = { programme: 'À jouer', brouillon: 'Brouillon (non validé)', valide: 'Validé', reporte: 'Reporté', annule: 'Annulé' };
const champ = 'w-full rounded-lg border px-3 py-3 min-h-[48px] bg-white';
const bouton = 'rounded-lg px-4 py-3 font-semibold min-h-[48px]';
type P = { e: Etat; maj: (f: (x: Etat) => Etat) => void; say: (m: string | null) => void };

const Logo = ({ src, taille = 36 }: { src?: string; taille?: number }) =>
  src ? <img src={src} alt="" style={{ width: taille, height: taille }} className="rounded-full object-cover" /> : <span style={{ width: taille, height: taille }} className="inline-block rounded-full bg-slate-200" />;
const Boite = ({ titre, children }: { titre: string; children: React.ReactNode }) => (
  <section className="rounded-xl border bg-white p-4"><h2 className="mb-3 text-xl font-bold">{titre}</h2>{children}</section>);

function Tableau({ e, n }: { e: Etat; n?: number }) {
  const l = classement(e).slice(0, n);
  if (l.length === 0) return <p>Ajoutez des équipes pour voir le classement.</p>;
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[430px] text-center">
      <thead><tr className="text-sm text-slate-500"><th>#</th><th className="text-left">Équipe</th><th>MJ</th><th>V</th><th>N</th><th>D</th><th>BP</th><th>BC</th><th>Diff</th><th>Pts</th></tr></thead>
      <tbody>{l.map((x, i) => (
        <tr key={x.id} className={'border-t ' + (i === 0 && x.mj > 0 ? 'bg-green-100' : '')}>
          <td className="py-2">{i + 1}</td><td className="text-left"><span className="mr-2 inline-block align-middle"><Logo src={x.logo} taille={24} /></span>{x.nom}</td>
          <td>{x.mj}</td><td>{x.v}</td><td>{x.n}</td><td>{x.d}</td><td>{x.bp}</td><td>{x.bc}</td><td>{x.db > 0 ? '+' : ''}{x.db}</td><td className="font-bold">{x.pts}</td></tr>))}</tbody>
    </table></div>);
}

function Accueil({ e }: P) {
  const nom = (id: string) => e.equipes.find(t => t.id === id)?.nom ?? '?';
  const val = e.matchs.filter(m => m.statut === 'valide');
  const buts = val.reduce((s, m) => s + (m.bd ?? 0) + (m.be ?? 0), 0);
  const cartes: [string, string, string][] = [['Équipes', String(e.equipes.length), 'bg-blue-600'], ['Matchs joués', String(val.length), 'bg-green-600'], ['Matchs à venir', String(e.matchs.filter(m => m.statut === 'programme').length), 'bg-amber-600'], ['Buts marqués', String(buts), 'bg-purple-600'], ['Buts par match', val.length ? (buts / val.length).toFixed(2).replace('.', ',') : '0', 'bg-teal-700']];
  const dern = val.slice().sort((a, b) => b.journee - a.journee).slice(0, 3);
  const prochains = e.matchs.filter(m => m.statut === 'programme').sort((a, b) => a.journee - b.journee).slice(0, 3);
  const top = stats(e).buteurs.slice(0, 3);
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{cartes.map(([t, v, c]) => <div key={t} className={'rounded-xl p-4 text-white ' + c}><b className="block text-3xl">{v}</b>{t}</div>)}</div>
      <Boite titre="Classement général"><Tableau e={e} n={5} /></Boite>
      <div className="grid gap-4 md:grid-cols-3">
        <Boite titre="Derniers résultats">{dern.length === 0 ? <p>Aucun résultat validé.</p> : dern.map(m => <p key={m.id} className="border-t py-2">J{m.journee} · {nom(m.dom)} <b className="text-green-700">{m.bd} - {m.be}</b> {nom(m.ext)}</p>)}</Boite>
        <Boite titre="Prochaines rencontres">{prochains.length === 0 ? <p>Aucun match à venir.</p> : prochains.map(m => <p key={m.id} className="border-t py-2">J{m.journee} · {nom(m.dom)} contre {nom(m.ext)}</p>)}</Boite>
        <Boite titre="Meilleurs buteurs">{top.length === 0 ? <p>Aucun but enregistré.</p> : top.map((b, i) => <p key={b.id} className="flex justify-between border-t py-2"><span>{i + 1}. {b.nom} <span className="text-sm text-slate-500">{b.equipe}</span></span><b>{b.n}</b></p>)}</Boite>
      </div>
    </div>);
}

function Equipes({ e, maj, say }: P) {
  const [id, setId] = useState<string | null>(null);
  const [nom, setNom] = useState(''); const [ville, setVille] = useState(''); const [coach, setCoach] = useState(''); const [logo, setLogo] = useState('');
  const vider = () => { setId(null); setNom(''); setVille(''); setCoach(''); setLogo(''); };
  function enregistrer() {
    if (!nom.trim()) { say('Le nom de l’équipe est obligatoire.'); return; }
    const t = { id: id ?? uid(), nom: nom.trim(), ville, entraineur: coach, logo };
    maj(x => ({ ...x, equipes: id ? x.equipes.map(q => q.id === id ? t : q) : [...x.equipes, t] }));
    say(id ? 'Équipe modifiée.' : 'Équipe ajoutée.'); vider();
  }
  function supprimer(t: { id: string; nom: string }) {
    if (e.matchs.some(m => m.dom === t.id || m.ext === t.id)) { say('Suppression impossible : cette équipe a des matchs.'); return; }
    if (!window.confirm(`Supprimer ${t.nom} et ses joueurs ?`)) return;
    maj(x => ({ ...x, equipes: x.equipes.filter(q => q.id !== t.id), joueurs: x.joueurs.filter(j => j.equipeId !== t.id), ajust: x.ajust.filter(a => a.equipeId !== t.id) }));
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Boite titre={id ? 'Modifier l’équipe' : 'Ajouter une équipe'}><div className="grid gap-3">
        <input className={champ} placeholder="Nom de l’équipe" value={nom} onChange={v => setNom(v.target.value)} />
        <input className={champ} placeholder="Ville" value={ville} onChange={v => setVille(v.target.value)} />
        <input className={champ} placeholder="Entraîneur" value={coach} onChange={v => setCoach(v.target.value)} />
        <label className="text-sm">Logo (appareil photo ou galerie)<input className={champ} type="file" accept="image/*" onChange={async v => { const f = v.target.files?.[0]; if (f) try { setLogo(await photoVersDataUrl(f)); } catch (x) { say((x as Error).message); } }} /></label>
        {logo && <Logo src={logo} taille={56} />}
        <div className="flex gap-2"><button className={bouton + ' flex-1 bg-green-600 text-white'} onClick={enregistrer}>{id ? 'Enregistrer' : 'Ajouter'}</button>{id && <button className={bouton + ' border'} onClick={vider}>Annuler</button>}</div>
      </div></Boite>
      <Boite titre={`Équipes (${e.equipes.length})`}>
        {e.equipes.length === 0 && <p>Aucune équipe. Ajoutez la première.</p>}
        {e.equipes.map(t => (
          <div key={t.id} className="flex items-center gap-3 border-t py-2"><Logo src={t.logo} taille={40} />
            <div className="flex-1"><b>{t.nom}</b><br /><span className="text-sm text-slate-500">{[t.ville, t.entraineur].filter(Boolean).join(' · ')}</span></div>
            <button className="rounded-lg border px-3 py-2 min-h-[44px]" onClick={() => { setId(t.id); setNom(t.nom); setVille(t.ville); setCoach(t.entraineur); setLogo(t.logo); }}>Modifier</button>
            <button className="rounded-lg border border-red-600 px-3 py-2 text-red-600 min-h-[44px]" onClick={() => supprimer(t)}>Supprimer</button></div>))}
      </Boite>
    </div>);
}

function Joueurs({ e, maj, say }: P) {
  const [nom, setNom] = useState(''); const [num, setNum] = useState(''); const [poste, setPoste] = useState(POSTES[2]); const [eq, setEq] = useState(''); const [photo, setPhoto] = useState('');
  const [filtre, setFiltre] = useState('');
  const st = stats(e);
  function ajouter() {
    if (!nom.trim() || !eq) { say('Le nom et l’équipe sont obligatoires.'); return; }
    maj(x => ({ ...x, joueurs: [...x.joueurs, { id: uid(), nom: nom.trim(), numero: num ? +num : null, poste, equipeId: eq, photo }] }));
    setNom(''); setNum(''); setPhoto(''); say('Joueur ajouté.');
  }
  const vus = e.joueurs.filter(j => !filtre || j.equipeId === filtre);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Boite titre="Ajouter un joueur">{e.equipes.length === 0 ? <p>Ajoutez d’abord des équipes.</p> : <div className="grid gap-3">
        <input className={champ} placeholder="Nom complet" value={nom} onChange={v => setNom(v.target.value)} />
        <div className="grid grid-cols-2 gap-3"><input className={champ} inputMode="numeric" placeholder="N° de maillot" value={num} onChange={v => setNum(v.target.value.replace(/\D/g, ''))} />
          <select className={champ} value={poste} onChange={v => setPoste(v.target.value)}>{POSTES.map(p => <option key={p}>{p}</option>)}</select></div>
        <select className={champ} value={eq} onChange={v => setEq(v.target.value)}><option value="">Choisir l’équipe</option>{e.equipes.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>
        <label className="text-sm">Photo (appareil photo ou galerie)<input className={champ} type="file" accept="image/*" onChange={async v => { const f = v.target.files?.[0]; if (f) try { setPhoto(await photoVersDataUrl(f)); } catch (x) { say((x as Error).message); } }} /></label>
        <button className={bouton + ' bg-green-600 text-white'} onClick={ajouter}>Ajouter le joueur</button></div>}</Boite>
      <Boite titre={`Joueurs (${vus.length})`}>
        <select className={champ + ' mb-2'} value={filtre} onChange={v => setFiltre(v.target.value)}><option value="">Toutes les équipes</option>{e.equipes.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>
        {vus.length === 0 && <p>Aucun joueur à afficher.</p>}
        {vus.map(j => (
          <div key={j.id} className="border-t py-2"><div className="flex items-center gap-3"><Logo src={j.photo} taille={40} />
            <div className="flex-1"><b>{j.numero ?? '–'} · {j.nom}</b><br /><span className="text-sm text-slate-500">{j.poste} · {e.equipes.find(t => t.id === j.equipeId)?.nom} · {st.but.get(j.id) ?? 0} but(s) · 🟨 {st.jaune.get(j.id) ?? 0} · 🟥 {st.rouge.get(j.id) ?? 0}</span></div>
            <button className="rounded-lg border border-red-600 px-3 py-2 text-red-600 min-h-[44px]" onClick={() => window.confirm(`Supprimer ${j.nom} ?`) && maj(x => ({ ...x, joueurs: x.joueurs.filter(q => q.id !== j.id) }))}>Supprimer</button></div>
            <label className="mt-1 block text-sm">Transférer vers<select className={champ} value={j.equipeId} onChange={v => { maj(x => ({ ...x, joueurs: x.joueurs.map(q => q.id === j.id ? { ...q, equipeId: v.target.value } : q) })); say(`${j.nom} transféré.`); }}>{e.equipes.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</select></label></div>))}
      </Boite>
    </div>);
}

function Matchs({ e, maj, say }: P) {
  const [nj, setNj] = useState('1'); const [nd, setNd] = useState(''); const [ne, setNe] = useState(''); const [ndate, setNdate] = useState('');
  const [selId, setSelId] = useState<string | null>(null);
  const [sd, setSd] = useState(''); const [se, setSe] = useState(''); const [obs, setObs] = useState('');
  const [ek, setEk] = useState<Evt['kind']>('but'); const [ej, setEj] = useState(''); const [em, setEm] = useState('');
  const nom = (id: string) => e.equipes.find(t => t.id === id)?.nom ?? '?';
  const sel = e.matchs.find(m => m.id === selId) ?? null;
  const patch = (id: string, p: Partial<Match>) => maj(x => ({ ...x, matchs: x.matchs.map(m => m.id === id ? { ...m, ...p } : m) }));
  function creer() {
    if (!nd || !ne || nd === ne) { say('Choisissez deux équipes différentes.'); return; }
    maj(x => ({ ...x, matchs: [...x.matchs, { id: uid(), journee: +nj || 1, dom: nd, ext: ne, date: ndate, bd: null, be: null, statut: 'programme', obs: '', evts: [] }] }));
    say('Match programmé.');
  }
  function ouvrir(m: Match) { setSelId(m.id); setSd(m.bd?.toString() ?? ''); setSe(m.be?.toString() ?? ''); setObs(m.obs); setEj(''); say(null); }
  function enregistrer(valider: boolean) {
    if (!sel) return;
    const a = parseInt(sd, 10), b = parseInt(se, 10);
    if (Number.isNaN(a) || Number.isNaN(b)) { say('Saisissez le score des deux équipes avant d’enregistrer.'); return; }
    if (valider && !window.confirm(`Valider ${nom(sel.dom)} ${a} - ${b} ${nom(sel.ext)} ? Le classement sera mis à jour.`)) return;
    const statut: Statut = valider || sel.statut === 'valide' ? 'valide' : 'brouillon';
    patch(sel.id, { bd: a, be: b, obs, statut });
    say(statut === 'valide' ? 'Résultat validé. Le classement est à jour.' : 'Brouillon enregistré. Il n’influence pas le classement.');
  }
  const joueursMatch = sel ? e.joueurs.filter(j => j.equipeId === sel.dom || j.equipeId === sel.ext) : [];
  const nomJ = (id: string) => e.joueurs.find(j => j.id === id)?.nom ?? '?';
  const lib = { but: '⚽ But', jaune: '🟨 Carton jaune', rouge: '🟥 Carton rouge' };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Boite titre="Programmer un match">{e.equipes.length < 2 ? <p>Ajoutez au moins deux équipes.</p> : <div className="grid gap-3">
        <input className={champ} inputMode="numeric" placeholder="Journée" value={nj} onChange={v => setNj(v.target.value.replace(/\D/g, ''))} />
        <select className={champ} value={nd} onChange={v => setNd(v.target.value)}><option value="">Équipe à domicile</option>{e.equipes.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>
        <select className={champ} value={ne} onChange={v => setNe(v.target.value)}><option value="">Équipe visiteuse</option>{e.equipes.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>
        <input className={champ} type="datetime-local" value={ndate} onChange={v => setNdate(v.target.value)} />
        <button className={bouton + ' bg-blue-700 text-white'} onClick={creer}>Programmer</button></div>}
        <h2 className="mb-2 mt-6 text-xl font-bold">Matchs ({e.matchs.length})</h2>
        {e.matchs.slice().sort((a, b) => a.journee - b.journee).map(m => (
          <button key={m.id} onClick={() => ouvrir(m)} className={'block w-full border-t py-3 text-left min-h-[48px] ' + (m.id === selId ? 'bg-blue-50' : '')}>
            <span className="text-sm text-slate-500">J{m.journee} · {ETAT[m.statut]}{m.date ? ' · ' + new Date(m.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : ''}</span><br />
            <b>{nom(m.dom)} {m.bd ?? ''} - {m.be ?? ''} {nom(m.ext)}</b></button>))}
      </Boite>
      <Boite titre="Saisie du résultat">{!sel ? <p>Touchez un match pour saisir son résultat.</p> : <div className="grid gap-3">
        <p><b>{nom(sel.dom)}</b> contre <b>{nom(sel.ext)}</b> · <span className={sel.statut === 'valide' ? 'text-green-700' : 'text-red-600'}>{ETAT[sel.statut]}</span></p>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">Buts {nom(sel.dom)}<input className={champ} inputMode="numeric" value={sd} onChange={v => setSd(v.target.value.replace(/\D/g, ''))} /></label>
          <label className="text-sm">Buts {nom(sel.ext)}<input className={champ} inputMode="numeric" value={se} onChange={v => setSe(v.target.value.replace(/\D/g, ''))} /></label></div>
        <textarea className={champ} rows={2} placeholder="Observations du match" value={obs} onChange={v => setObs(v.target.value)} />
        <div className="flex flex-wrap gap-2">
          {sel.statut !== 'valide' && <button className={bouton + ' flex-1 border'} onClick={() => enregistrer(false)}>Enregistrer en brouillon</button>}
          <button className={bouton + ' flex-1 bg-green-600 text-white'} onClick={() => enregistrer(true)}>{sel.statut === 'valide' ? 'Enregistrer la correction' : 'Valider le résultat'}</button></div>
        <div className="flex gap-2">
          <button className="flex-1 rounded-lg border px-3 py-2 min-h-[44px]" onClick={() => { patch(sel.id, { statut: 'reporte' }); say('Match reporté.'); }}>Reporter</button>
          <button className="flex-1 rounded-lg border border-red-600 px-3 py-2 text-red-600 min-h-[44px]" onClick={() => window.confirm('Annuler ce match ?') && patch(sel.id, { statut: 'annule' })}>Annuler le match</button>
          <button className="flex-1 rounded-lg border px-3 py-2 min-h-[44px]" onClick={() => patch(sel.id, { statut: 'programme', bd: null, be: null })}>Remettre à jouer</button></div>
        <h3 className="mt-2 font-bold">Buteurs et cartons</h3>
        <div className="grid grid-cols-3 gap-2">
          <select className={champ} value={ek} onChange={v => setEk(v.target.value as Evt['kind'])}><option value="but">But</option><option value="jaune">Jaune</option><option value="rouge">Rouge</option></select>
          <select className={champ + ' col-span-2'} value={ej} onChange={v => setEj(v.target.value)}><option value="">Joueur</option>{joueursMatch.map(j => <option key={j.id} value={j.id}>{j.nom}</option>)}</select>
          <input className={champ} inputMode="numeric" placeholder="Minute" value={em} onChange={v => setEm(v.target.value.replace(/\D/g, ''))} />
          <button className={bouton + ' col-span-2 bg-blue-700 text-white'} onClick={() => { if (!ej) { say('Choisissez un joueur.'); return; } patch(sel.id, { evts: [...sel.evts, { id: uid(), kind: ek, joueurId: ej, minute: em ? +em : null }] }); setEm(''); }}>Ajouter</button></div>
        {sel.evts.slice().sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0)).map(v => (
          <div key={v.id} className="flex items-center justify-between border-t py-2"><span>{v.minute ?? '–'}′ {lib[v.kind]} · {nomJ(v.joueurId)}</span>
            <button className="rounded-lg border border-red-600 px-3 py-2 text-red-600 min-h-[44px]" onClick={() => patch(sel.id, { evts: sel.evts.filter(q => q.id !== v.id) })}>Retirer</button></div>))}
      </div>}</Boite>
    </div>);
}

function Sanctions({ e, maj, say }: P) {
  const [eq, setEq] = useState(''); const [pts, setPts] = useState('-3'); const [motif, setMotif] = useState('');
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Boite titre="Ajuster les points d’une équipe"><div className="grid gap-3">
        <p className="text-sm text-slate-600">Les résultats des matchs ne sont pas modifiés. Un nombre négatif retire des points.</p>
        <select className={champ} value={eq} onChange={v => setEq(v.target.value)}><option value="">Choisir l’équipe</option>{e.equipes.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>
        <input className={champ} inputMode="numeric" value={pts} onChange={v => setPts(v.target.value.replace(/[^\d-]/g, ''))} />
        <input className={champ} placeholder="Motif de la sanction" value={motif} onChange={v => setMotif(v.target.value)} />
        <button className={bouton + ' bg-red-600 text-white'} onClick={() => { const n = parseInt(pts, 10); if (!eq || Number.isNaN(n) || n === 0 || !motif.trim()) { say('Choisissez l’équipe, un nombre de points non nul et un motif.'); return; } maj(x => ({ ...x, ajust: [...x.ajust, { id: uid(), equipeId: eq, points: n, motif: motif.trim() }] })); setMotif(''); say('Ajustement enregistré. Le classement est à jour.'); }}>Enregistrer</button></div></Boite>
      <Boite titre={`Ajustements (${e.ajust.length})`}>{e.ajust.length === 0 && <p>Aucun ajustement.</p>}
        {e.ajust.map(a => <div key={a.id} className="flex items-center justify-between border-t py-2"><span><b>{e.equipes.find(t => t.id === a.equipeId)?.nom}</b> : <b className={a.points < 0 ? 'text-red-600' : 'text-green-700'}>{a.points > 0 ? '+' : ''}{a.points}</b><br /><span className="text-sm text-slate-500">{a.motif}</span></span>
          <button className="rounded-lg border px-3 py-2 min-h-[44px]" onClick={() => maj(x => ({ ...x, ajust: x.ajust.filter(q => q.id !== a.id) }))}>Retirer</button></div>)}</Boite>
    </div>);
}

function Sauvegarde({ e, maj, say }: P) {
  async function exporter() {
    const json = JSON.stringify(e, null, 2);
    const fichier = `sauvegarde-championnat-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.isNativePlatform()) {
        const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
        const { Share } = await import('@capacitor/share');
        const r = await Filesystem.writeFile({ path: fichier, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
        await Share.share({ title: 'Sauvegarde du championnat', url: r.uri });
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fichier; a.click();
      }
      say('Sauvegarde créée. Gardez ce fichier en lieu sûr.');
    } catch { say('Partage annulé ou impossible.'); }
  }
  async function importer(f: File) {
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.equipes) || !Array.isArray(d.matchs) || !Array.isArray(d.joueurs)) throw new Error();
      if (!window.confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) return;
      maj(() => ({ ...vide, ...d })); say('Sauvegarde restaurée.');
    } catch { say('Fichier invalide : ce n’est pas une sauvegarde du championnat.'); }
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Boite titre="Vos données"><p className="mb-3">Tout est enregistré uniquement sur ce téléphone, sans Internet. Si vous désinstallez l’application ou effacez ses données, tout est perdu : faites une sauvegarde régulière.</p>
        <button className={bouton + ' w-full bg-blue-700 text-white'} onClick={exporter}>Créer et partager une sauvegarde</button>
        <label className="mt-4 block text-sm">Restaurer une sauvegarde<input className={champ} type="file" accept="application/json,.json" onChange={v => { const f = v.target.files?.[0]; if (f) importer(f); v.target.value = ''; }} /></label></Boite>
      <Boite titre="Nouvelle saison"><p className="mb-3">Efface les équipes, joueurs, matchs et sanctions. Faites d’abord une sauvegarde.</p>
        <button className={bouton + ' w-full border border-red-600 text-red-600'} onClick={() => window.confirm('Tout effacer et recommencer ?') && (maj(x => ({ ...vide, annee: x.annee, debut: x.debut, fin: x.fin })), say('Données effacées.'))}>Tout effacer</button></Boite>
    </div>);
}

export default function App() {
  const [e, setE] = useState<Etat | null>(null);
  const [tab, setTab] = useState<Onglet>('accueil');
  const [msg, setMsg] = useState<string | null>(null);
  const tabRef = useRef(tab); tabRef.current = tab;
  useEffect(() => {
    setE(charger());
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) navigator.serviceWorker.register((process.env.NEXT_PUBLIC_BASE_PATH || '') + '/sw.js').catch(() => {});
      } catch { /* ignoré */ }
    })();
    let h: { remove: () => void } | undefined;
    (async () => {
      try {
        const { App: Cap } = await import('@capacitor/app');
        h = await Cap.addListener('backButton', () => { if (tabRef.current !== 'accueil') setTab('accueil'); else Cap.exitApp(); });
      } catch { /* navigateur : pas de bouton retour Android */ }
    })();
    return () => h?.remove();
  }, []);
  if (!e) return <p className="p-6">Chargement…</p>;
  const maj = (f: (x: Etat) => Etat) => { const n = f(e); setE(n); if (!sauver(n)) setMsg('Enregistrement impossible : l’espace de stockage du téléphone est plein.'); };
  const p: P = { e, maj, say: setMsg };
  const sel = 'rounded-lg border border-blue-300 bg-blue-950 px-3 py-2 text-white min-h-[44px]';
  const saison = e.fin < e.debut ? `${e.annee} – ${e.annee + 1}` : `${e.annee}`;
  return (
    <div className="min-h-screen" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <header className="bg-marine px-4 py-3 text-white">
        <h1 className="text-2xl font-bold md:text-4xl">{e.nom}</h1>
        <p className="text-blue-200">Saison {saison} · {MOIS[e.debut]} à {MOIS[e.fin]}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="text-xs">Année<br /><select className={sel} value={e.annee} onChange={v => maj(x => ({ ...x, annee: +v.target.value }))}>{ANNEES.map(a => <option key={a}>{a}</option>)}</select></label>
          <label className="text-xs">Mois de début<br /><select className={sel} value={e.debut} onChange={v => maj(x => ({ ...x, debut: +v.target.value }))}>{MOIS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
          <label className="text-xs">Mois de fin<br /><select className={sel} value={e.fin} onChange={v => maj(x => ({ ...x, fin: +v.target.value }))}>{MOIS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></label>
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto" aria-label="Menu principal">
          {MENU.map(([k, t]) => <button key={k} onClick={() => { setTab(k); setMsg(null); }} aria-current={tab === k ? 'page' : undefined} className={'whitespace-nowrap rounded-lg px-4 py-3 min-h-[48px] ' + (tab === k ? 'bg-green-600 font-semibold' : 'bg-blue-900')}>{t}</button>)}
        </nav>
      </header>
      <main className="p-4">
        {msg && <p role="status" className="mb-3 rounded-lg bg-yellow-100 p-3 font-semibold text-slate-900">{msg}</p>}
        {tab === 'accueil' && <Accueil {...p} />}
        {tab === 'equipes' && <Equipes {...p} />}
        {tab === 'joueurs' && <Joueurs {...p} />}
        {tab === 'matchs' && <Matchs {...p} />}
        {tab === 'classement' && <Boite titre="Classement général"><Tableau e={e} /></Boite>}
        {tab === 'sanctions' && <Sanctions {...p} />}
        {tab === 'sauvegarde' && <Sauvegarde {...p} />}
      </main>
    </div>);
}
