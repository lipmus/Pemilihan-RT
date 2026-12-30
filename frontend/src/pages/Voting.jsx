import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, fotoUrl } from '../lib/api.js';

const IKON_CHECK = 'M9.55 17.05 4.5 12l1.4-1.4 3.65 3.65 8.55-8.55L19.5 7.1z';
const SHADOW = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)]';

// ElevenLabs: kanvas putih hangat, pill hitam, tipograf ringan, mobile-first.
export default function VotingPage() {
  const { slug } = useParams();
  const [publik, setPublik] = useState(null);
  const [kode, setKode] = useState('');
  const [err, setErr] = useState('');
  const [pilihan, setPilihan] = useState(null);
  const [stage, setStage] = useState('kode'); // kode | pilih | konfirmasi | selesai
  const [loading, setLoading] = useState(false);

  // Kode bisa datang lewat # agar tidak masuk log server
  useEffect(() => {
    const h = window.location.hash.replace('#', '').trim();
    if (h) setKode(h.toUpperCase());
  }, []);

  useEffect(() => {
    api('/publik/' + slug).then(setPublik).catch(e => setErr(e.message));
  }, [slug]);

  const cekKode = async (e) => {
    e?.preventDefault();
    setErr(''); setLoading(true);
    try {
      await api('/cek-kode', { method: 'POST', body: { slug, kode: kode.trim() } });
      setStage('pilih');
    } catch (e2) { setErr(e2.message); }
    finally { setLoading(false); }
  };

  const kirimSuara = async () => {
    setErr(''); setLoading(true);
    try {
      await api('/suara', { method: 'POST', body: { slug, kode: kode.trim(), calon_id: pilihan } });
      setStage('selesai');
    } catch (e2) { setErr(e2.message); }
    finally { setLoading(false); }
  };

  if (!publik) {
    return (
      <div className="min-h-full grid place-items-center p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-surface-3 border-t-ink animate-spin" />
          <div className="text-ink-3 text-xs uppercase tracking-widest font-medium">Memuat…</div>
        </div>
      </div>
    );
  }

  const { pemilihan, calon } = publik;
  const dibuka = pemilihan.status === 'dibuka';

  if (stage === 'selesai') {
    return (
      <div className="min-h-full grid place-items-center p-6">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto w-20 h-20 rounded-full bg-ink grid place-items-center mb-7">
            <svg viewBox="0 0 24 24" className="w-9 h-9 fill-white"><path d={IKON_CHECK} /></svg>
          </div>
          <h1 className="text-3xl font-light tracking-tight">Suara tersimpan</h1>
          <p className="mt-3 text-ink-2">Terima kasih sudah memilih.</p>
          <p className="mt-10 text-ink-2 text-[11px] uppercase tracking-widest font-medium">
            Hasil dibuka setelah voting ditutup
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-20 bg-page/85 backdrop-blur-md border-b border-line">
        <div className="max-w-md mx-auto px-5 py-4 flex items-center gap-3">
          <img src="/logo.png" alt="" className="w-9 h-9 rounded-full shrink-0" />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-widest text-ink-2 font-medium">Pemilihan</div>
            <h1 className="text-sm font-semibold leading-tight truncate">{pemilihan.judul}</h1>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-md mx-auto px-5 pt-8 pb-12">
        {!dibuka && (
          <div className={`mb-5 rounded-2xl px-4 py-3 text-sm font-medium flex items-center gap-2.5 border ${
            pemilihan.status === 'draft' ? 'bg-surface-2 border-line text-ink-2' : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            {pemilihan.status === 'draft'
              ? 'Voting belum dibuka'
              : <span>Voting ditutup — <a href={`/v/${slug}/hasil`} className="underline underline-offset-2 font-semibold">lihat hasil</a></span>}
          </div>
        )}
        {err && (
          <div className="mb-5 rounded-2xl px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {err}
          </div>
        )}

        {stage === 'kode' && (
          <form onSubmit={cekKode} className="space-y-6">
            <div className="pt-6">
              <div className="text-[11px] uppercase tracking-[0.2em] text-ink-2 font-medium mb-3">Masukkan kode</div>
              <h2 className="text-[32px] leading-[1.15] font-light tracking-tight">
                Masukkan 8 karakter kode dari panitia
              </h2>
            </div>

            <input
              value={kode}
              onChange={e => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder="••••••••"
              maxLength={8}
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-surface text-center font-mono font-semibold text-3xl tracking-[0.3em] py-5 rounded-2xl border border-line shadow-[inset_0_0_0_1px_rgba(0,0,0,0.02),0_1px_2px_rgba(0,0,0,0.04)] focus:border-ink transition-colors placeholder:text-ink-3/40"
            />

            <button
              type="submit"
              disabled={!dibuka || kode.trim().length !== 8 || loading}
              className="w-full h-14 rounded-full bg-ink text-white font-semibold text-base hover:bg-green-hi active:scale-[0.98] transition disabled:bg-surface-3 disabled:text-ink-3 disabled:scale-100"
            >
              {loading ? 'Memeriksa…' : 'Lanjut'}
            </button>

            <p className="text-center text-ink-2 text-sm leading-relaxed">
              Satu kode berlaku untuk satu suara.
            </p>
          </form>
        )}

        {stage === 'pilih' && (
          <div className="space-y-3">
            <div className="pb-3 pt-2">
              <div className="text-[11px] uppercase tracking-[0.2em] text-ink-2 font-medium mb-2">Langkah 2 dari 3</div>
              <h2 className="text-[32px] leading-[1.15] font-light tracking-tight">Pilih satu calon</h2>
            </div>

            {calon.length === 0 && (
              <div className="rounded-2xl bg-surface p-8 text-center text-ink-2 border border-line">
                Belum ada calon terdaftar.
              </div>
            )}

            <div className="space-y-4">
              {calon.map(c => {
                const aktif = pilihan === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPilihan(c.id)}
                    className={`relative w-full text-left rounded-3xl overflow-hidden transition active:scale-[0.99] ${
                      aktif ? 'bg-surface ring-2 ring-ink' : `bg-surface hover:bg-surface-2 border border-line ${SHADOW}`
                    }`}
                  >
                    {/* Nomor calon di atas */}
                    <div className="px-4 pt-4 pb-3 flex items-center justify-between">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                        aktif ? 'bg-ink text-white' : 'bg-surface-2 text-ink-2'
                      }`}>No. {c.nomor_urut}</span>
                      <span className={`w-6 h-6 rounded-full grid place-items-center border ${
                        aktif ? 'border-ink bg-ink' : 'border-ink-3'
                      }`}>
                        {aktif && <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white"><path d={IKON_CHECK} /></svg>}
                      </span>
                    </div>

                    {/* Foto besar penuh */}
                    {fotoUrl(c.foto)
                      ? <img src={fotoUrl(c.foto)} alt={c.nama}
                          className="w-full aspect-[3/4] object-cover bg-surface-2" />
                      : <div className="w-full aspect-[3/4] bg-surface-2 grid place-items-center">
                          <svg viewBox="0 0 24 24" className="w-1/3 h-1/3 fill-surface-3"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-7 2-7 4.5V21h14v-2.5C19 16 16 14 12 14Z"/></svg>
                        </div>}

                    <div className="p-4 text-center">
                      <div className="font-semibold text-lg leading-tight">{c.nama}</div>
                      <div className="text-ink-3 text-sm leading-relaxed whitespace-pre-line break-words mt-2">{c.resume}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!pilihan || loading}
              onClick={() => setStage('konfirmasi')}
              className="w-full h-14 rounded-full bg-ink text-white font-semibold text-base hover:bg-green-hi active:scale-[0.98] transition disabled:bg-surface-3 disabled:text-ink-3 disabled:scale-100 mt-3"
            >
              Lanjut
            </button>
          </div>
        )}

        {stage === 'konfirmasi' && (() => {
          const c = calon.find(x => x.id === pilihan);
          return (
            <div className="space-y-5">
              <div className="pt-2">
                <div className="text-[11px] uppercase tracking-[0.2em] text-ink-2 font-medium mb-2">Langkah 3 dari 3</div>
                <h2 className="text-[32px] leading-[1.15] font-light tracking-tight">Konfirmasi</h2>
              </div>

              {c && (
                <div className={`rounded-2xl bg-surface border border-line p-5 flex items-center gap-4 ${SHADOW}`}>
                  {fotoUrl(c.foto)
                    ? <img src={fotoUrl(c.foto)} alt={c.nama} className="w-24 h-24 rounded-xl object-cover shrink-0" />
                    : <div className="w-24 h-24 rounded-xl bg-surface-2 grid place-items-center text-ink-3 font-light text-3xl shrink-0">{c.nomor_urut}</div>}
                  <div>
                    <div className="text-[10px] text-ink-2 uppercase tracking-widest font-medium mb-1">Nomor urut {c.nomor_urut}</div>
                    <div className="text-xl font-semibold leading-tight">{c.nama}</div>
                  </div>
                </div>
              )}

              <p className="text-sm text-ink-2 leading-relaxed bg-surface-2 rounded-2xl p-4">
                Pastikan pilihan benar. Setelah dikirim, suara <b className="text-ink font-semibold">tidak bisa diubah</b> dan kode langsung hangus.
              </p>

              <div className="flex gap-3">
                <button type="button" onClick={() => setStage('pilih')}
                  className="h-14 px-6 rounded-full bg-surface border border-line text-ink font-semibold active:scale-[0.98] transition">
                  Kembali
                </button>
                <button type="button" onClick={kirimSuara} disabled={loading}
                  className="flex-1 h-14 rounded-full bg-ink text-white font-semibold text-base hover:bg-green-hi active:scale-[0.98] transition disabled:bg-surface-3 disabled:text-ink-3">
                  {loading ? 'Mengirim…' : 'Kirim suara'}
                </button>
              </div>
            </div>
          );
        })()}
      </main>

    </div>
  );
}
