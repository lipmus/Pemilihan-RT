import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const SHADOW = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)]';
const CARD = `bg-surface border border-line rounded-2xl ${SHADOW}`;
const INPUT = 'bg-surface-2 px-3 py-2 rounded-xl border border-line focus:border-ink transition-colors text-sm';
const BTN_DARK = 'rounded-full bg-ink text-white font-semibold text-sm hover:bg-green-hi active:scale-[0.98] transition disabled:bg-surface-3 disabled:text-ink-3 disabled:scale-100';
const BTN_SOFT = 'rounded-full bg-surface border border-line text-ink font-semibold text-xs hover:bg-surface-2 transition';

// Panel kode: kode asli selalu terlihat + status + nama/no WA + kirim WA
export default function TabKode({ eventId, event, refresh, bump }) {
  const [status, setStatus] = useState(null);
  const [list, setList] = useState([]);
  const [jumlah, setJumlah] = useState(50);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ganti, setGanti] = useState('');
  const [gantiHasil, setGantiHasil] = useState('');
  const [showPrint, setShowPrint] = useState(false);
  const [filter, setFilter] = useState('semua');

  const load = async () => {
    try {
      const [s, l] = await Promise.all([
        api(`/admin/events/${eventId}/kode/status`),
        api(`/admin/events/${eventId}/kode`),
      ]);
      setStatus(s); setList(l);
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, [eventId, refresh]);

  const generate = async () => {
    setErr('');
    setBusy(true);
    try {
      await api(`/admin/events/${eventId}/kode/generate`, { method: 'POST', body: { jumlah } });
      load(); bump();
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  };

  const gantiKode = async (e) => {
    e.preventDefault();
    setErr(''); setGantiHasil('');
    try {
      const r = await api(`/admin/events/${eventId}/kode/ganti`, { method: 'POST', body: { kode: ganti.trim() } });
      setGantiHasil(r.kode_baru);
      setGanti('');
      load(); bump();
    } catch (e2) { setErr(e2.message); }
  };

  const simpanKontak = async (kode, nama, no_wa) => {
    try {
      await api(`/admin/kode/${kode.id}`, { method: 'PATCH', body: { nama, no_wa } });
      setList(l => l.map(x => x.id === kode.id ? { ...x, nama: nama || null, no_wa: no_wa || null } : x));
    } catch (e2) { alert(e2.message); }
  };

  if (!status) return <div className="py-16 text-center text-ink-3 text-xs uppercase tracking-widest font-medium">Memuat…</div>;

  const waLink = (nomor, kode) => {
    const n = String(nomor).replace(/[^0-9]/g, '').replace(/^0/, '62');
    const link = `${window.location.origin}/v/${event.slug}#${kode}`;
    const text = `Halo, ini kode pemilihan Anda.\n\nKode: ${kode}\nLink: ${link}\n\nJangan bagikan kode ini. Satu kode = satu suara.`;
    return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
  };

  const filtered = list.filter(k => {
    if (filter === 'terpakai') return k.status === 'terpakai';
    if (filter === 'belum') return k.status === 'belum';
    if (filter === 'dibatalkan') return k.status === 'dibatalkan';
    return true;
  });

  const codes = list.filter(k => k.status !== 'dibatalkan').map(k => k.kode).filter(Boolean);
  const bisaTambah = event.status !== 'ditutup';

  return (
    <div className="space-y-3">
      <section className="grid grid-cols-4 gap-2">
        <Stat label="Total" value={status.total} />
        <Stat label="Belum" value={status.belum} />
        <Stat label="Terpakai" value={status.terpakai} highlight />
        <Stat label="Batal" value={status.dibatalkan} />
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mb-3">Tambah kode</h2>
        <div className="flex gap-2">
          <input type="number" min="1" max="10000" value={jumlah}
            onChange={e => setJumlah(e.target.value)}
            className={`${INPUT} w-28 text-center font-semibold text-lg`} />
          <button onClick={generate} disabled={busy || !bisaTambah} className={`${BTN_DARK} flex-1 h-11`}>
            {busy ? 'Membuat…' : 'Generate kode'}
          </button>
        </div>
        <p className="mt-2 text-xs text-ink-3">
          {bisaTambah
            ? 'Kode 8 karakter, tanpa 0/O/1/I/L. Bisa ditambah selama voting berlangsung, kode baru ikut daftar di bawah.'
            : 'Event sudah ditutup — kode tidak bisa ditambah lagi.'}
        </p>
        {event.status === 'dibuka' && (
          <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Voting sedang berjalan. Kode baru yang dibuat sekarang langsung berlaku.
          </p>
        )}
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mb-2">Ganti kode hilang</h2>
        <form onSubmit={gantiKode} className="flex gap-2">
          <input value={ganti} onChange={e => setGanti(e.target.value.toUpperCase())} maxLength={8}
            placeholder="Kode lama"
            className={`${INPUT} flex-1 font-mono tracking-widest text-center`} />
          <button className={`${BTN_SOFT} px-5`} disabled={event.status === 'ditutup'}>Ganti</button>
        </form>
        {gantiHasil && (
          <div className="mt-3 p-3 rounded-xl bg-surface-2 border border-line text-center">
            <div className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mb-1">Kode pengganti</div>
            <div className="text-2xl font-mono font-semibold tracking-[0.2em] select-all">{gantiHasil}</div>
          </div>
        )}
      </section>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">{err}</div>}

      {/* Panel daftar kode */}
      <section className={`${CARD} p-5`}>
        <div className="flex flex-wrap items-center gap-2 justify-between mb-4">
          <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold">Daftar kode ({list.length})</h2>
          <div className="flex gap-1.5">
            {[['semua','Semua'],['belum','Belum'],['terpakai','Terpakai'],['dibatalkan','Batal']].map(([k,l]) => (
              <button key={k} onClick={() => setFilter(k)}
                className={`px-3 h-7 rounded-full text-[11px] font-semibold transition ${
                  filter === k ? 'bg-ink text-white' : 'bg-surface-2 text-ink-2 hover:bg-surface-3'
                }`}>{l}</button>
            ))}
            <button onClick={() => setShowPrint(v => !v)}
              className={`px-3 h-7 rounded-full text-[11px] font-semibold transition bg-surface-2 text-ink-2 hover:bg-surface-3`}>
              {showPrint ? 'Tutup lembar' : 'Lembar cetak'}
            </button>
          </div>
        </div>

        {filtered.length === 0 && <p className="text-ink-3 text-sm py-6 text-center">Belum ada kode.</p>}

        <div className="space-y-2">
          {filtered.map(k => (
            <KodeRow key={k.id} kode={k} waLink={waLink} onSave={simpanKontak} />
          ))}
        </div>

        {showPrint && codes.length > 0 && (
          <div className="no-print-screen mt-5 pt-5 border-t border-line">
            <div className="no-print flex items-center justify-between mb-3">
              <h3 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold">Lembar cetak ({codes.length} kode aktif)</h3>
              <button onClick={() => window.print()} className={`${BTN_DARK} px-4 h-8 text-xs`}>Cetak</button>
            </div>
            <div id="print-sheet" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {codes.map((c, i) => (
                <div key={i} className="ticket border border-dashed border-line rounded-lg p-3 text-center break-inside-avoid">
                  <div className="text-[9px] text-ink-3 uppercase tracking-widest mb-1">Kode pemilihan</div>
                  <div className="font-mono font-semibold text-lg tracking-wider">{c}</div>
                  <div className="mt-2 text-[8px] text-ink-3">Potong di garis putus-putus</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function KodeRow({ kode, waLink, onSave }) {
  const [nama, setNama] = useState(kode.nama || '');
  const [wa, setWa] = useState(kode.no_wa || '');
  const dirty = nama !== (kode.nama || '') || wa !== (kode.no_wa || '');

  const badge = kode.status === 'terpakai' ? 'bg-ink text-white'
    : kode.status === 'belum' ? 'bg-surface-3 text-ink-2' : 'bg-red-50 text-red-700';
  const label = kode.status === 'terpakai' ? 'Terpakai' : kode.status === 'belum' ? 'Belum' : 'Batal';

  const terpakai = kode.status === 'terpakai';

  return (
    <div className={`rounded-xl border p-3 ${terpakai ? 'bg-surface border-line/60' : 'bg-surface-2 border-line'}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className={`font-mono font-semibold text-base tracking-wider select-all ${
          terpakai ? 'line-through text-ink-3' : ''
        }`}>{kode.kode || '—'}</span>
        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${badge}`}>{label}</span>
        {terpakai && (
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-green-600 shrink-0" aria-label="Sudah dipakai">
            <path d="M9.55 17.05 4.5 12l1.4-1.4 3.65 3.65 8.55-8.55L19.5 7.1z"/>
          </svg>
        )}
        <span className="text-ink-3 text-[10px] ml-auto">#{kode.id}</span>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <input value={nama} onChange={e => setNama(e.target.value)} placeholder="Nama pemegang"
          className={`${INPUT} flex-1 min-w-0`} />
        <input value={wa} onChange={e => setWa(e.target.value)} placeholder="No WA (08…)"
          inputMode="tel" className={`${INPUT} flex-1 min-w-0 font-mono`} />
        {(dirty) && (
          <button onClick={() => onSave(kode, nama, wa)}
            className={`${BTN_DARK} px-4 h-9 text-xs`}>Simpan</button>
        )}
        {wa.trim() && (
          <a href={waLink(wa, kode.kode)} target="_blank" rel="noreferrer"
            className="px-4 h-9 grid place-items-center rounded-full bg-ink text-white font-semibold text-xs hover:bg-green-hi transition shrink-0">
            Kirim WA
          </a>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div className={`${CARD} p-3 text-center`}>
      <div className={`text-2xl font-light tracking-tight ${highlight ? 'text-ink' : 'text-ink-2'}`}>{value ?? 0}</div>
      <div className="text-[9px] uppercase tracking-widest text-ink-3 font-semibold mt-0.5">{label}</div>
    </div>
  );
}
