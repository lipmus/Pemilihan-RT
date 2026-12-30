import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, fotoUrl } from '../lib/api.js';

const SHADOW = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)]';
const IKON_CHECK = 'M9.55 17.05 4.5 12l1.4-1.4 3.65 3.65 8.55-8.55L19.5 7.1z';

// F10: Hasil publik — hanya muncul setelah ditutup
export default function HasilPage() {
  const { slug } = useParams();
  const [hasil, setHasil] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/hasil/' + slug).then(setHasil).catch(e => setErr(e.message));
  }, [slug]);

  if (err) {
    return (
      <div className="min-h-full grid place-items-center p-6">
        <div className="text-center max-w-sm">
          <div className="text-lg font-semibold text-red-700">{err}</div>
          <a href={`/v/${slug}`} className="mt-4 inline-block text-sm underline underline-offset-2 text-ink-2">Kembali</a>
        </div>
      </div>
    );
  }
  if (!hasil) {
    return (
      <div className="min-h-full grid place-items-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-surface-3 border-t-ink animate-spin" />
      </div>
    );
  }

  const max = Math.max(...hasil.calon.map(c => c.total_suara), 0);
  const juara = max > 0 ? hasil.calon.filter(c => c.total_suara === max) : [];
  const seri = juara.length > 1;

  return (
    <div className="min-h-full">
      <header className="border-b border-line bg-page/85 backdrop-blur-md">
        <div className="max-w-md mx-auto px-5 py-6">
          <div className="text-[10px] uppercase tracking-widest text-ink-2 font-medium">Hasil pemilihan</div>
          <h1 className="text-2xl font-light tracking-tight leading-tight mt-1">{hasil.judul}</h1>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto px-5 py-6 space-y-4">
        <div className={`rounded-2xl bg-surface border border-line p-6 text-center ${SHADOW}`}>
          <div className="text-[10px] uppercase tracking-widest text-ink-2 font-medium">Total suara sah</div>
          <div className="text-5xl font-light tracking-tight mt-2">{hasil.total}</div>
          {seri && <div className="mt-2 text-xs font-semibold text-amber-700">Suara seri — perlu pemilihan ulang</div>}
        </div>

        {hasil.calon.map(c => {
          const menang = !seri && max > 0 && c.total_suara === max;
          return (
            <div key={c.nomor_urut}
              className={`rounded-2xl overflow-hidden bg-surface border ${menang ? 'border-ink ring-1 ring-ink' : 'border-line'} ${SHADOW}`}>
              {/* Nomor + status menang */}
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

              {/* Foto besar */}
              {fotoUrl(c.foto)
                ? <img src={fotoUrl(c.foto)} alt={c.nama} className="w-full aspect-[3/4] object-cover bg-surface-2" />
                : <div className="w-full aspect-[3/4] bg-surface-2 grid place-items-center">
                    <svg viewBox="0 0 24 24" className="w-1/3 h-1/3 fill-surface-3"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7 2-7 4.5V21h14v-2.5C19 16 16 14 12 14Z"/></svg>
                  </div>}

              {/* Nama + keterangan */}
              <div className="px-4 pt-3 text-center">
                <div className="font-semibold text-lg leading-tight">{c.nama}</div>
                {c.resume && (
                  <p className="mt-2 text-sm text-ink-2 leading-relaxed whitespace-pre-line break-words min-h-[5.5em]">
                    {c.resume}
                  </p>
                )}
              </div>

              {/* Vote + persen di bawah */}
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

        <p className="text-center text-xs text-ink-3 pt-2">Hasil resmi setelah verifikasi panitia.</p>
      </main>
    </div>
  );
}
