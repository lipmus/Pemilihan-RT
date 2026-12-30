import { useEffect, useState } from 'react';
import { api, setToken, getToken } from '../lib/api.js';

const SHADOW = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)]';

export default function AdminPage() {
  const [authed, setAuthed] = useState(!!getToken());
  if (!authed) return <Login onSuccess={() => setAuthed(true)} />;
  return <EventAdminList onLogout={() => { setToken(null); setAuthed(false); }} />;
}

function Login({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = await api('/auth/login', { method: 'POST', body: { username, password: pw } });
      setToken(r.token); onSuccess();
    } catch (e2) { setErr(e2.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-full grid place-items-center p-5">
      <form onSubmit={submit} className={`w-full max-w-sm bg-surface border border-line rounded-3xl p-7 space-y-4 ${SHADOW}`}>
        <div className="mb-7">
          <img src="/logo.png" alt="Logo Pemilihan RT" className="w-14 h-14 rounded-full mb-5" />
          <h1 className="text-2xl font-light tracking-tight">Masuk admin</h1>
          <p className="text-ink-3 text-sm mt-1">Panitia pemilihan</p>
        </div>
        {err && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">{err}</div>}
        <input value={username} onChange={e => setUsername(e.target.value)} type="text" required
          placeholder="Username" autoCapitalize="none"
          className="w-full bg-surface-2 px-4 py-3.5 rounded-xl border border-line focus:border-ink transition-colors text-sm" />
        <input value={pw} onChange={e => setPw(e.target.value)} type="password" required minLength={6}
          placeholder="Password"
          className="w-full bg-surface-2 px-4 py-3.5 rounded-xl border border-line focus:border-ink transition-colors text-sm" />
        <button disabled={busy}
          className="w-full h-12 rounded-full bg-ink text-white font-semibold text-sm hover:bg-green-hi active:scale-[0.98] transition disabled:opacity-50">
          {busy ? 'Memproses…' : 'Masuk'}
        </button>
        <p className="text-xs text-ink-3 text-center">Login pertama otomatis membuat akun admin.</p>
        <a href="/" className="block text-center text-xs text-ink-2 underline underline-offset-2">Kembali ke halaman pemilih</a>
      </form>
    </div>
  );
}

function EventAdminList({ onLogout }) {
  const [events, setEvents] = useState(null);
  const [judul, setJudul] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/admin/events').then(setEvents).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);

  const buat = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const ev = await api('/admin/events', { method: 'POST', body: { judul } });
      window.location.href = `/admin/e/${ev.id}`;
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };

  const hapus = async (ev) => {
    // Event selesai berisi hasil resmi -> wajib ketik HAPUS
    if (ev.status === 'ditutup') {
      const t = prompt(`Event selesai "${ev.judul}" berisi hasil resmi.\n\nKetik HAPUS untuk menghapus permanen (calon, kode, dan hasil ikut terhapus).`);
      if (t === null) return;
      if (t.trim() !== 'HAPUS') { alert('Konfirmasi salah, event tidak dihapus.'); return; }
      try { await api(`/admin/events/${ev.id}`, { method: 'DELETE', body: { konfirmasi: 'HAPUS' } }); load(); }
      catch (e2) { alert(e2.message); }
      return;
    }
    if (!confirm(`Hapus event "${ev.judul}"?`)) return;
    try { await api(`/admin/events/${ev.id}`, { method: 'DELETE' }); load(); }
    catch (e2) { alert(e2.message); }
  };

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 bg-page/85 backdrop-blur-md border-b border-line">
        <div className="max-w-3xl mx-auto px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/logo.png" alt="" className="w-9 h-9 rounded-full shrink-0" />
            <h1 className="text-sm font-semibold truncate">Admin Pemilihan</h1>
          </div>
          <button onClick={onLogout} className="shrink-0 px-4 py-2 rounded-full bg-surface border border-line text-xs font-medium text-ink-2 hover:text-ink transition">
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-6 space-y-4">
        <section className={`bg-surface border border-line rounded-2xl p-5 ${SHADOW}`}>
          <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mb-3">Buat event baru</h2>
          <form onSubmit={buat} className="flex flex-col sm:flex-row gap-2">
            <input value={judul} onChange={e => setJudul(e.target.value)} required
              placeholder="Mis. Pemilihan Ketua RT 2027–2028"
              className="flex-1 bg-surface-2 px-4 py-3 rounded-xl border border-line focus:border-ink transition-colors text-sm" />
            <button disabled={busy}
              className="px-5 py-3 rounded-full bg-ink text-white font-semibold text-sm hover:bg-green-hi active:scale-[0.98] transition disabled:opacity-50">
              {busy ? 'Membuat…' : 'Buat event'}
            </button>
          </form>
          <p className="mt-2 text-xs text-ink-3">Di dalam event: kelola calon, kode unik, buka/tutup voting, dan lihat hasil.</p>
        </section>

        {err && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">{err}</div>}

        {!events && <div className="py-10 text-center text-ink-3 text-xs uppercase tracking-widest font-medium">Memuat…</div>}

        {events && events.length === 0 && (
          <div className="py-10 text-center text-ink-3 text-sm">Belum ada event. Buat event pertama di atas.</div>
        )}

        <div className="space-y-2">
          {events && events.map(ev => {
            const badge = ev.status === 'dibuka' ? 'bg-ink text-white'
              : ev.status === 'draft' ? 'bg-surface-3 text-ink-2' : 'bg-red-50 text-red-700';
            return (
              <div key={ev.id} className={`bg-surface border border-line rounded-2xl p-5 flex items-center gap-4 ${SHADOW}`}>
                <a href={`/admin/e/${ev.id}`} className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${badge}`}>{ev.status}</span>
                    <span className="text-ink-3 text-[11px]">{ev.jumlah_calon} calon · {ev.jumlah_kode} kode</span>
                  </div>
                  <div className="font-semibold truncate">{ev.judul}</div>
                </a>
                {ev.status !== 'dibuka' && (
                  <button onClick={() => hapus(ev)}
                    className="shrink-0 w-9 h-9 rounded-full bg-surface-2 border border-line text-ink-3 hover:text-red-600 transition grid place-items-center">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/></svg>
                  </button>
                )}
                <a href={`/admin/e/${ev.id}`}
                  className="shrink-0 px-4 h-9 grid place-items-center rounded-full bg-ink text-white font-semibold text-xs hover:bg-green-hi transition">
                  Kelola
                </a>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
