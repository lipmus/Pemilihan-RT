import { useEffect, useState } from 'react';
import { api, fotoUrl } from '../lib/api.js';

const SHADOW = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)]';
const IKON_CHECK = 'M9.55 17.05 4.5 12l1.4-1.4 3.65 3.65 8.55-8.55L19.5 7.1z';

// F10: Hasil — backend menolak (403) selama voting belum ditutup.
export default function TabHasil({ eventId, event, refresh }) {
  const [hasil, setHasil] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api(`/admin/events/${eventId}/hasil`)
      .then(setHasil)
      .catch(e => { setHasil(null); setMsg(e.message); });
  }, [refresh, eventId]);

  if (!hasil) {
    return (
      <div className="bg-surface rounded-2xl p-12 text-center border border-line">
        <div className="mx-auto w-12 h-12 rounded-full bg-surface-2 grid place-items-center mb-5">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-ink-3"><path d="M12 2a5 5 0 0 1 5 5v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v3h6V7a3 3 0 0 0-3-3Z"/></svg>
        </div>
        <div className="text-lg font-semibold">{msg || 'Hasil belum tersedia'}</div>
        {event && <div className="mt-2 text-ink-3 text-sm">Status: <b className="uppercase tracking-wide">{event.status}</b></div>}
        <p className="mt-4 text-ink-3 text-sm">Hasil baru bisa dilihat setelah voting ditutup.</p>
      </div>
    );
  }

  const max = Math.max(...hasil.calon.map(c => c.total_suara), 0);
  const juara = max > 0 ? hasil.calon.filter(c => c.total_suara === max) : [];
  const seri = juara.length > 1;

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl bg-surface border border-line p-6 text-center ${SHADOW}`}>
        <div className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold">Total suara sah</div>
        <div className="text-5xl font-light tracking-tight mt-2">{hasil.total}</div>
        {seri && <div className="mt-2 text-xs font-semibold text-amber-700">Suara seri — perlu pemilihan ulang</div>}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {hasil.calon.map(c => {
          const menang = !seri && max > 0 && c.total_suara === max;
          return (
            <div key={c.nomor_urut}
              className={`rounded-2xl overflow-hidden bg-surface border ${menang ? 'border-ink ring-1 ring-ink' : 'border-line'} ${SHADOW}`}>
              <div className="px-4 pt-4 pb-3 flex items-center justify-between">
                <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  menang ? 'bg-ink text-white' : 'bg-surface-2 text-ink-2'
                }`}>No. {c.nomor_urut}</span>
                {menang && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-green-600"><path d={IKON_CHECK} /></svg>
                    Terpilih
                  </span>
                )}
              </div>

              {fotoUrl(c.foto)
                ? <img src={fotoUrl(c.foto)} alt={c.nama} className="w-full aspect-[3/4] object-cover bg-surface-2" />
                : <div className="w-full aspect-[3/4] bg-surface-2 grid place-items-center">
                    <svg viewBox="0 0 24 24" className="w-1/3 h-1/3 fill-surface-3"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7 2-7 4.5V21h14v-2.5C19 16 16 14 12 14Z"/></svg>
                  </div>}

              <div className="px-4 pt-3 text-center">
                <div className="font-semibold text-lg leading-tight">{c.nama}</div>
                {c.resume && (
                  <p className="mt-2 text-sm text-ink-2 leading-relaxed whitespace-pre-line break-words min-h-[5.5em]">
                    {c.resume}
                  </p>
                )}
              </div>

              <div className="px-4 pb-4 pt-3 text-center">
                <div className="text-4xl font-light tracking-tight leading-none">{c.total_suara}</div>
                <div className="text-[10px] uppercase tracking-widest text-ink-3 font-semibold mt-1">suara</div>
                <div className="mt-2 inline-block px-3 py-1 rounded-full bg-surface-2 text-sm font-semibold">{c.persen}%</div>
                <div className="mt-3 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-500 ${menang ? 'bg-ink' : 'bg-ink-3'}`}
                    style={{ width: `${max ? (100 * c.total_suara / max) : 0}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
