import { useEffect, useState } from 'react';
import { api, fotoUrl } from '../lib/api.js';

const SHADOW = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)]';
const CARD = `bg-surface border border-line rounded-2xl ${SHADOW}`;
const INPUT = 'w-full bg-surface-2 px-4 py-3 rounded-xl border border-line focus:border-ink transition-colors text-sm';
const BTN_DARK = 'rounded-full bg-ink text-white font-semibold text-sm hover:bg-green-hi active:scale-[0.98] transition disabled:bg-surface-3 disabled:text-ink-3 disabled:scale-100';

export default function TabPemilihan({ eventId, event, refresh, bump }) {
  const pemilihan = event;
  const [calon, setCalon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [newCalon, setNewCalon] = useState({ nama: '', resume: '' });
  const [uploadingId, setUploadingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const c = await api(`/admin/events/${eventId}/calon`);
      setCalon(c);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [refresh]);

  const updateJudul = async (e) => {
    e.preventDefault();
    try { await api(`/admin/events/${eventId}`, { method: 'PUT', body: { judul: e.target.judul.value } }); bump(); }
    catch (e2) { alert(e2.message); }
  };

  const updateStatus = async (status) => {
    if (status === 'ditutup' && !confirm('Tutup voting? Status tidak bisa dibuka lagi.')) return;
    try { await api(`/admin/events/${eventId}/status`, { method: 'POST', body: { status } }); bump(); }
    catch (e2) { alert(e2.message); }
  };

  const addCalon = async (e) => {
    e.preventDefault();
    try {
      await api(`/admin/events/${eventId}/calon`, { method: 'POST', body: newCalon });
      setNewCalon({ nama: '', resume: '' }); load(); bump();
    } catch (e2) { alert(e2.message); }
  };

  const uploadFoto = async (e, id) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return alert('Ukuran maksimal 2 MB');
    setUploadingId(id);
    const fd = new FormData();
    fd.append('foto', file);
    try { await api(`/admin/calon/${id}/foto`, { method: 'POST', form: fd }); load(); bump(); }
    catch (e2) { alert(e2.message); }
    finally { setUploadingId(null); }
  };

  const deleteCalon = async (id) => {
    if (!confirm('Hapus calon ini?')) return;
    try { await api(`/admin/calon/${id}`, { method: 'DELETE' }); load(); bump(); }
    catch (e2) { alert(e2.message); }
  };

  if (loading) return <div className="py-16 text-center text-ink-3 text-xs uppercase tracking-widest font-medium">Memuat…</div>;
  if (err) return <div className="py-16 text-center text-red-600 font-medium">{err}</div>;

  const draft = pemilihan.status === 'draft';
  const badge = pemilihan.status === 'dibuka' ? 'bg-ink text-white'
    : pemilihan.status === 'draft' ? 'bg-surface-3 text-ink-2' : 'bg-red-50 text-red-700';

  return (
    <div className="space-y-3">
      <section className={`${CARD} p-5`}>
        <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mb-3">Judul pemilihan</h2>
        <form onSubmit={updateJudul} className="flex flex-col sm:flex-row gap-2">
          <input name="judul" defaultValue={pemilihan.judul} disabled={!draft} className={`${INPUT} flex-1 disabled:opacity-60`} />
          <button disabled={!draft} className={`${BTN_DARK} px-5 py-3`}>Simpan</button>
        </form>
      </section>

      <section className={`${CARD} p-5`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold">Status voting</h2>
          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${badge}`}>{pemilihan.status}</span>
        </div>
        <div className="flex gap-2">
          <button disabled={pemilihan.status !== 'draft'} onClick={() => updateStatus('dibuka')}
            className={`${BTN_DARK} flex-1 h-11`}>Buka voting</button>
          <button disabled={pemilihan.status !== 'dibuka'} onClick={() => updateStatus('ditutup')}
            className="flex-1 h-11 rounded-full bg-surface border border-line text-ink font-semibold text-sm hover:bg-red-50 hover:text-red-700 transition disabled:opacity-40">
            Tutup voting
          </button>
        </div>
        <p className="mt-3 text-xs text-ink-3">Draft → Dibuka → Ditutup. Satu arah, tidak bisa kembali.</p>
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mb-3">Data calon</h2>

        {draft && (
          <form onSubmit={addCalon} className="space-y-2 mb-5 pb-5 border-b border-line">
            <input value={newCalon.nama} onChange={e => setNewCalon({ ...newCalon, nama: e.target.value })}
              placeholder="Nama calon" required className={INPUT} />
            <textarea value={newCalon.resume} onChange={e => setNewCalon({ ...newCalon, resume: e.target.value })}
              placeholder="Resume singkat — visi, misi, pekerjaan" rows={2}
              className={`${INPUT} resize-none`} />
            <button className={`${BTN_DARK} w-full h-11`}>Tambah calon</button>
          </form>
        )}

        <div className="space-y-2">
          {calon.length === 0 && <p className="text-ink-3 text-sm py-4 text-center">Belum ada calon.</p>}
          {calon.map(c => (
            <div key={c.id} className="flex gap-3 items-center bg-surface-2 rounded-xl p-3">
              <div className="relative shrink-0">
                {fotoUrl(c.foto)
                  ? <img src={fotoUrl(c.foto)} alt={c.nama} className="w-14 h-14 rounded-lg object-cover" />
                  : <div className="w-14 h-14 rounded-lg bg-surface-3 grid place-items-center font-semibold text-ink-3">{c.nomor_urut}</div>}
                {draft && (
                  <input type="file" accept="image/jpeg,image/png" onChange={e => uploadFoto(e, c.id)}
                    disabled={uploadingId === c.id}
                    className="absolute inset-0 opacity-0 cursor-pointer" title="Ganti foto" />
                )}
                {uploadingId === c.id && (
                  <div className="absolute inset-0 bg-white/70 rounded-lg grid place-items-center text-[10px] font-bold">…</div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold truncate text-sm">{c.nomor_urut}. {c.nama}</div>
                <div className="text-ink-3 text-xs line-clamp-2 mt-0.5">{c.resume || '—'}</div>
              </div>
              {draft && (
                <button onClick={() => deleteCalon(c.id)}
                  className="shrink-0 w-9 h-9 rounded-full bg-surface border border-line text-ink-3 hover:text-red-600 transition grid place-items-center">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/></svg>
                </button>
              )}
            </div>
          ))}
        </div>
        {draft && <p className="mt-3 text-xs text-ink-3">Klik foto untuk mengganti gambar (JPG/PNG, maks 2 MB).</p>}
      </section>
    </div>
  );
}
