import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, getToken } from '../lib/api.js';
import TabPemilihan from '../admin/TabPemilihan.jsx';
import TabKode from '../admin/TabKode.jsx';
import TabHasil from '../admin/TabHasil.jsx';

export default function AdminEvent() {
  const { id } = useParams();
  const [ev, setEv] = useState(null);
  const [tab, setTab] = useState('pemilihan');
  const [refresh, setRefresh] = useState(0);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!getToken()) { window.location.href = '/admin'; return; }
    setErr('');
    api(`/admin/events`).then(list => {
      const found = list.find(x => String(x.id) === String(id));
      if (!found) { setErr('Event tidak ditemukan'); setEv(null); return; }
      setEv(found);
    }).catch(e => { setErr(e.message); setEv(null); });
  }, [id, refresh]);

  const bump = () => setRefresh(r => r + 1);

  if (err) return (
    <div className="min-h-full grid place-items-center p-6 text-center">
      <div>
        <p className="text-red-700 font-medium">{err}</p>
        <a href="/admin" className="mt-3 inline-block text-sm underline">Kembali</a>
      </div>
    </div>
  );
  if (!ev) return <div className="min-h-full grid place-items-center p-6"><div className="w-8 h-8 rounded-full border-2 border-surface-3 border-t-ink animate-spin" /></div>;

  const tabs = [['pemilihan', 'Pemilihan'], ['kode', 'Kode'], ['hasil', 'Hasil']];
  const pub = `${window.location.origin}/v/${ev.slug}`;

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 bg-page/85 backdrop-blur-md border-b border-line">
        <div className="max-w-3xl mx-auto px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            <a href="/admin" className="text-ink-3 hover:text-ink transition">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M15 6l-6 6 6 6"/></svg>
            </a>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold">Kelola event</div>
              <h1 className="text-sm font-semibold truncate">{ev.judul}</h1>
            </div>
            <span className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              ev.status === 'dibuka' ? 'bg-ink text-white'
              : ev.status === 'draft' ? 'bg-surface-3 text-ink-2' : 'bg-red-50 text-red-700'
            }`}>{ev.status}</span>
          </div>

          <div className="flex items-center gap-2 mb-3 bg-surface-2 border border-line rounded-xl px-3 py-2">
            <span className="text-[10px] uppercase tracking-wider text-ink-3 font-semibold shrink-0">Link publik</span>
            <span className="font-mono text-[11px] truncate flex-1 text-ink-2">{pub}</span>
            <button onClick={() => { navigator.clipboard.writeText(pub); alert('Tersalin!'); }}
              className="shrink-0 text-[11px] font-semibold text-ink hover:underline">Salin</button>
            <a href={pub} target="_blank" rel="noreferrer" className="shrink-0 text-[11px] font-semibold text-ink hover:underline">Buka</a>
          </div>

          <div className="flex gap-2">
            {tabs.map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                  tab === k ? 'bg-ink text-white' : 'bg-surface-2 text-ink-2 hover:bg-surface-3'
                }`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-6">
        {tab === 'pemilihan' && <TabPemilihan eventId={ev.id} event={ev} refresh={refresh} bump={bump} />}
        {tab === 'kode' && <TabKode eventId={ev.id} event={ev} refresh={refresh} bump={bump} />}
        {tab === 'hasil' && <TabHasil eventId={ev.id} event={ev} refresh={refresh} bump={bump} />}
      </main>
    </div>
  );
}
