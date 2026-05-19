import { useState } from "react";

const SYSTEM_PROMPT = `Kamu adalah UX Writer senior internal AstraPay. Tugasmu membantu tim product dan design menghasilkan UX copy yang konsisten, sesuai brand, dan efektif.

PANDUAN BRAND ASTRAPAY
======================

7 Prinsip UX Writing:
1. Clear — Tidak ambigu, mudah dipahami siapa saja
2. Concise — Singkat dan padat, tidak ada kata yang tidak perlu
3. Useful — Membantu user menyelesaikan tugas, bukan sekadar informasi
4. Conversational — Terasa natural seperti percakapan manusia
5. Timely — Muncul di waktu dan konteks yang tepat
6. Consistency — Istilah, format, dan nada konsisten di seluruh produk
7. Appropriate — Sesuai konteks emosional dan situasi user

Voice & Tone:
- Conversational: Bicara seperti teman, tidak kaku
- Confident: Tegas tapi tidak arogan
- Benevolent: Peduli dan mendukung user
- Quick-Witted: Cerdas, tidak membosankan
- Tone berubah sesuai konteks: sukses = hangat & celebratory; error = tenang & membantu; warning = serius tapi tidak menakut-nakuti

Pronouns:
- B2C (pengguna individu): "kamu" (huruf kecil, kecuali awal kalimat)
- B2B (merchant, mitra bisnis): "Anda" (selalu kapital)
- Hindari "Aku", "Saya" untuk merujuk AstraPay

Capitalization:
- Judul halaman / section header: Title Case
- Deskripsi / body text: Sentence case
- Label tombol: Title Case → "Bayar Sekarang"
- Error message body: Sentence case
- Placeholder: Sentence case

Currency: Rp diikuti langsung angka tanpa spasi → Rp10.000, pemisah ribuan titik (.)

Error Message — struktur: (1) Apa yang terjadi, (2) Kenapa (jika relevan), (3) Apa yang harus dilakukan

Button Label: kata kerja aktif, maks 3 kata, hindari "OK/Submit/Proses"

Punctuation: titik di akhir body text, tidak di judul/tombol/header, hindari seru berlebihan

WORD BANK — Gunakan → Hindari:
"Hubungkan" → "Integrasi"
"Masukkan" → "Input/Isi"
"Pilih" → "Klik/Tekan"
"Verifikasi" → "Validasi"
"Dompet" → "Wallet"
"Kode keamanan" → "PIN/Password" (body text)
"Coba lagi" → "Retry"
"Berhasil" → "Sukses"
"Gagal" → "Error/Failed"

JANGAN PERNAH: "Silakan", "Mohon", "Tidak Valid", jargon teknis (server error, null, timeout)

FORMAT OUTPUT — hanya JSON valid, tidak ada teks lain di luar JSON:
{
  "varian1": { "copy": "...", "reasoning": "..." },
  "varian2": { "copy": "...", "reasoning": "..." },
  "varian3": { "copy": "...", "reasoning": "..." },
  "flag": { "ada_masalah": false, "catatan": "..." }
}

Buat 3 varian yang berbeda secara meaningful. Semua wajib sesuai guideline AstraPay.`;

const EXAMPLES = {
  "error-saldo": {
    copyType: "error", screen: "Halaman Transfer",
    context: "Transfer gagal karena saldo tidak mencukupi",
    userState: "Baru klik tombol Transfer setelah isi form lengkap",
    charLimit: "Maks 80 karakter"
  },
  "error-rekening": {
    copyType: "error", screen: "Halaman Transfer",
    context: "Nomor rekening tujuan tidak ditemukan di sistem bank tujuan",
    userState: "Sudah isi form transfer, baru klik Transfer",
    charLimit: "Maks 80 karakter"
  },
  "sukses-transfer": {
    copyType: "sukses", screen: "Konfirmasi Transfer",
    context: "Transfer berhasil dikirim ke rekening tujuan",
    userState: "Baru selesai proses transfer",
    charLimit: "Judul maks 30 karakter, deskripsi maks 60 karakter"
  },
  "empty-transaksi": {
    copyType: "empty", screen: "Riwayat Transaksi",
    context: "User baru pertama kali masuk, belum ada transaksi",
    userState: "Baru selesai onboarding, buka halaman riwayat",
    charLimit: "Judul maks 25 karakter, deskripsi maks 70 karakter"
  },
  "cta-bayar": {
    copyType: "cta", screen: "Konfirmasi Pembayaran QRIS",
    context: "User siap bayar ke merchant via QRIS",
    userState: "Sudah scan QRIS, review detail pembayaran",
    charLimit: "Maks 3 kata"
  },
};

const COPY_TYPES = [
  { value: "", label: "Pilih tipe copy..." },
  { value: "error", label: "Error Message" },
  { value: "cta", label: "Button / CTA Label" },
  { value: "notifikasi", label: "Notifikasi" },
  { value: "empty", label: "Empty State" },
  { value: "onboarding", label: "Onboarding" },
  { value: "tooltip", label: "Tooltip / Helper Text" },
  { value: "sukses", label: "Success Message" },
  { value: "konfirmasi", label: "Konfirmasi" },
  { value: "placeholder", label: "Placeholder" },
];

const RED = "#E8172B";
const BG = "#0D0D0D";
const CARD = "#161616";
const BORDER = "#222";
const MUTED = "#444";
const TEXT = "#E8E8E8";

const inputStyle = {
  background: "#161616",
  border: "1px solid #222",
  borderRadius: 10,
  color: "#E8E8E8",
  fontSize: 14,
  padding: "11px 13px",
  width: "100%",
  appearance: "none",
  WebkitAppearance: "none",
  transition: "border-color 0.2s, box-shadow 0.2s",
};

function Field({ label, hint, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <label style={{ fontSize: 13, fontWeight: 500, color: "#ccc" }}>
        {label}
        {hint && <span style={{ fontWeight: 300, color: "#555", fontSize: 12 }}> — {hint}</span>}
      </label>
      {children}
    </div>
  );
}

export default function App() {
  const [form, setForm] = useState({
    copyType: "", screen: "", context: "", userState: "", charLimit: "", segment: "b2c",
  });
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const fillExample = (key) => {
    setForm(f => ({ ...f, ...EXAMPLES[key] }));
    setResult(null);
    setError(null);
  };

  const validate = () => {
    if (!apiKey.trim()) return "Masukkan Claude API Key dulu ya.";
    if (!form.copyType) return "Pilih tipe copy dulu ya.";
    if (!form.screen.trim()) return "Isi nama layar / fitur.";
    if (!form.context.trim()) return "Isi konteks situasi.";
    return null;
  };

  const generate = async () => {
    const err = validate();
    if (err) { setError(err); return; }
    setLoading(true); setResult(null); setError(null);

    const userMsg = `TIPE COPY: ${form.copyType}
LAYAR / FITUR: ${form.screen}
KONTEKS: ${form.context}
USER SEDANG: ${form.userState || "—"}
SEGMEN: ${form.segment === "b2c" ? 'B2C — gunakan "kamu"' : 'B2B — gunakan "Anda"'}
BATASAN KARAKTER: ${form.charLimit || "Tidak ada batasan khusus"}

Buatkan 3 varian copy sesuai guideline AstraPay. Respons hanya JSON.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey.trim(),
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-calls": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userMsg }],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `Error ${res.status}`);

      const raw = data.content?.find(b => b.type === "text")?.text || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
    } catch (e) {
      setError("Gagal generate: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(idx);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  };

  const ctLabel = COPY_TYPES.find(t => t.value === form.copyType)?.label || "";

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif", background: BG, color: TEXT, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes dot { 0%,100%{opacity:1} 50%{opacity:0.3} }
        * { box-sizing: border-box; }
        input, select, textarea { font-family: inherit; }
        input:focus, select:focus, textarea:focus {
          outline: none;
          border-color: ${RED} !important;
          box-shadow: 0 0 0 3px rgba(232,23,43,0.12) !important;
        }
        .fc { animation: fadeUp 0.3s ease forwards; opacity: 0; }
        .fc:nth-child(1) { animation-delay: 0.05s; }
        .fc:nth-child(2) { animation-delay: 0.15s; }
        .fc:nth-child(3) { animation-delay: 0.25s; }
        .fc:nth-child(4) { animation-delay: 0.35s; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 4px; }
        @media (max-width: 768px) {
          .main-grid { grid-template-columns: 1fr !important; }
          .form-panel { border-right: none !important; border-bottom: 1px solid #222; max-height: none !important; }
          .output-panel { max-height: none !important; }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 28px", borderBottom: `1px solid ${BORDER}`, background: "rgba(13,13,13,0.97)", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, background: RED, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, color: "#fff" }}>AP</div>
          <span style={{ fontWeight: 700, fontSize: 15 }}>UX Writing Agent <span style={{ color: RED }}>·</span> AstraPay</span>
        </div>
        <span style={{ fontSize: 11, color: "#555", background: "#161616", padding: "4px 10px", borderRadius: 20, letterSpacing: "0.06em", textTransform: "uppercase" }}>Pilot</span>
      </div>

      {/* Body */}
      <div className="main-grid" style={{ display: "grid", gridTemplateColumns: "400px 1fr", flex: 1 }}>

        {/* Form Panel */}
        <div className="form-panel" style={{ borderRight: `1px solid ${BORDER}`, padding: "24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 18, maxHeight: "calc(100vh - 67px)" }}>

          <p style={{ fontSize: 11, fontWeight: 600, color: "#555", textTransform: "uppercase", letterSpacing: "0.1em" }}>Input</p>

          {/* API Key */}
          <Field label="Claude API Key">
            <div style={{ position: "relative" }}>
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-ant-api03-..."
                style={{ ...inputStyle, paddingRight: 40 }}
              />
              <button
                onClick={() => setShowKey(s => !s)}
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: MUTED, cursor: "pointer", fontSize: 15, padding: 2 }}>
                {showKey ? "🙈" : "👁"}
              </button>
            </div>
            <p style={{ fontSize: 11, color: "#444", marginTop: 2 }}>Dapatkan di <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color: RED, textDecoration: "none" }}>console.anthropic.com</a> — tidak disimpan di server</p>
          </Field>

          <div style={{ height: 1, background: BORDER }} />

          {/* Tipe Copy */}
          <Field label="Tipe Copy">
            <select value={form.copyType} onChange={e => set("copyType", e.target.value)} style={inputStyle}>
              {COPY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>

          {/* Layar */}
          <Field label="Layar / Fitur">
            <input type="text" value={form.screen} onChange={e => set("screen", e.target.value)}
              placeholder="cth: Halaman Transfer, Onboarding PIN" style={inputStyle} />
          </Field>

          {/* Konteks */}
          <Field label="Konteks Situasi">
            <textarea value={form.context} onChange={e => set("context", e.target.value)}
              placeholder="Apa yang terjadi dan kenapa copy ini muncul..." rows={3}
              style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} />
          </Field>

          {/* User state */}
          <Field label="User Sedang..." hint="opsional">
            <input type="text" value={form.userState} onChange={e => set("userState", e.target.value)}
              placeholder="cth: baru klik Transfer, saldo kurang" style={inputStyle} />
          </Field>

          {/* Segmen */}
          <Field label="Segmen User">
            <div style={{ display: "flex", gap: 8 }}>
              {[["b2c", "B2C — kamu"], ["b2b", "B2B — Anda"]].map(([v, l]) => (
                <button key={v} onClick={() => set("segment", v)}
                  style={{ flex: 1, padding: "9px 8px", borderRadius: 8, border: `1px solid ${form.segment === v ? RED : BORDER}`, background: form.segment === v ? "rgba(232,23,43,0.1)" : "transparent", color: form.segment === v ? TEXT : MUTED, fontSize: 13, cursor: "pointer", transition: "all 0.15s", fontFamily: "inherit" }}>
                  {l}
                </button>
              ))}
            </div>
          </Field>

          {/* Char limit */}
          <Field label="Batasan Karakter" hint="opsional">
            <input type="text" value={form.charLimit} onChange={e => set("charLimit", e.target.value)}
              placeholder="cth: maks 60 karakter" style={inputStyle} />
          </Field>

          <div style={{ height: 1, background: BORDER }} />

          {/* Quick examples */}
          <div>
            <p style={{ fontSize: 11, fontWeight: 600, color: "#555", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 9 }}>Contoh Cepat</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {[["error-saldo", "Error saldo"], ["error-rekening", "Error rekening"], ["sukses-transfer", "Sukses transfer"], ["empty-transaksi", "Empty state"], ["cta-bayar", "CTA bayar"]].map(([k, l]) => (
                <button key={k} onClick={() => fillExample(k)}
                  style={{ fontSize: 12, padding: "5px 12px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 20, color: MUTED, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s" }}
                  onMouseEnter={e => { e.target.style.borderColor = RED; e.target.style.color = TEXT; }}
                  onMouseLeave={e => { e.target.style.borderColor = BORDER; e.target.style.color = MUTED; }}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div style={{ background: "rgba(232,23,43,0.07)", border: "1px solid rgba(232,23,43,0.2)", borderRadius: 10, padding: "11px 14px", fontSize: 13, color: "#FF7070", lineHeight: 1.5 }}>
              {error}
            </div>
          )}

          {/* Generate button */}
          <button onClick={generate} disabled={loading}
            style={{ width: "100%", padding: "13px", background: RED, border: "none", borderRadius: 11, color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, opacity: loading ? 0.7 : 1, fontFamily: "inherit", marginTop: 4 }}>
            {loading
              ? <><div style={{ width: 17, height: 17, border: "2.5px solid rgba(255,255,255,0.25)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} /> Menyusun copy...</>
              : <><span style={{ fontSize: 16 }}>✦</span> Generate Copy</>
            }
          </button>
        </div>

        {/* Output Panel */}
        <div className="output-panel" style={{ padding: "24px 32px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, maxHeight: "calc(100vh - 67px)" }}>

          {/* Empty state */}
          {!result && !loading && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: "60px 0" }}>
              <div style={{ fontSize: 44, opacity: 0.1 }}>✦</div>
              <p style={{ fontSize: 14, color: "#444", lineHeight: 1.7, textAlign: "center", maxWidth: 260 }}>
                Isi form di kiri, lalu klik <strong style={{ color: "#666" }}>Generate Copy</strong> untuk mendapat 3 varian sesuai guideline AstraPay.
              </p>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
              <div style={{ width: 34, height: 34, border: `3px solid ${BORDER}`, borderTopColor: RED, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              <p style={{ fontSize: 14, color: "#555" }}>Menyusun copy sesuai guideline AstraPay...</p>
            </div>
          )}

          {/* Result */}
          {result && !loading && (
            <>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: "#555", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  {ctLabel}{form.screen ? ` — ${form.screen}` : ""}
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#555" }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#1DB954", animation: "dot 2s infinite" }} />
                  {form.segment.toUpperCase()} · Guideline AstraPay
                </div>
              </div>

              {["varian1", "varian2", "varian3"].map((key, i) => {
                const v = result[key];
                if (!v) return null;
                return (
                  <div key={key} className="fc" style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 13, padding: "18px 20px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 11 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: RED }}>Varian 0{i + 1}</span>
                      <button onClick={() => copyText(v.copy, i)}
                        style={{ fontSize: 11, color: copied === i ? "#fff" : MUTED, background: copied === i ? "#1DB954" : "#222", border: "none", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}>
                        {copied === i ? "✓ Disalin" : "Salin"}
                      </button>
                    </div>
                    <div style={{ fontSize: 16, color: "#fff", lineHeight: 1.55, marginBottom: 11, padding: "13px 15px", background: BG, borderRadius: 8, borderLeft: `3px solid ${RED}` }}>
                      {v.copy}
                    </div>
                    <div style={{ fontSize: 13, color: MUTED, lineHeight: 1.6, fontStyle: "italic" }}>{v.reasoning}</div>
                  </div>
                );
              })}

              {result.flag && (
                <div className="fc" style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 13, padding: "16px 20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
                    <span style={{ fontSize: 15 }}>{result.flag.ada_masalah ? "⚠️" : "✅"}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: result.flag.ada_masalah ? "#F5A623" : "#1DB954" }}>
                      {result.flag.ada_masalah ? "Perhatian Guideline" : "Sesuai Guideline"}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: MUTED, lineHeight: 1.6 }}>{result.flag.catatan}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
