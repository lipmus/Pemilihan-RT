import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// "/" bukan daftar event — langsung arahkan ke halaman pemilih event aktif.
// QR/amplop tetap pakai /v/<slug> jadi event tetap terpisah.
export default function RootRedirect() {
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/current')
      .then(ev => {
        const target = ev.status === 'ditutup' ? `/v/${ev.slug}/hasil` : `/v/${ev.slug}`;
        window.location.replace(target);
      })
      .catch(e => setErr(e.message));
  }, []);

  if (err) {
    return (
      <div className="min-h-full grid place-items-center p-6">
        <div className="text-center max-w-sm">
          <img src="/logo.png" alt="" className="w-14 h-14 rounded-full mx-auto mb-5" />
          <h1 className="text-2xl font-light tracking-tight">Belum ada pemilihan</h1>
          <p className="text-ink-3 text-sm mt-2">{err}</p>
          <a href="/admin" className="mt-6 inline-block text-sm font-semibold underline underline-offset-2">Masuk admin</a>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-full grid place-items-center p-6">
      <div className="w-8 h-8 rounded-full border-2 border-surface-3 border-t-ink animate-spin" />
    </div>
  );
}
