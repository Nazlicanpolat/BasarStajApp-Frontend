import React, { useState, useEffect } from "react";

/**
 * PreviewGeometryOverlayLayout – ÖNİZLEMELİ ŞABLON
 * -------------------------------------------------
 * • Haritanın ÜSTÜNDE NAVBAR (overlay)
 * • SAĞDA açılır/kapanır PANEL (Yeni Ekle + Kayıtlar)
 * • İçeride küçük, gömülü stiller -> Dış CSS gerektirmez
 * • Mock verilerle canlı tıklanabilir önizleme
 *
 * Entegrasyon noktaları (ileride):
 *   - onAdd, onDelete -> API çağrılarına bağlanacak
 *   - Map alanı placeholder; buraya gerçek MapView gelecek
 */

export default function PreviewGeometryOverlayLayout() {
  // --- State ---
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawMode, setDrawMode] = useState(null); // "Point" | "LineString" | "Polygon" | null
  const [form, setForm] = useState({ name: "", wkt: "" });
  const [list, setList] = useState([]);
  const [accAddOpen, setAccAddOpen] = useState(true);
  const [accListOpen, setAccListOpen] = useState(true);

  // --- Handlers (şimdilik mock) ---
  const onAdd = () => {
    if (!form.name || !form.wkt) return alert("Ad ve WKT zorunlu");
    const id = list.length ? Math.max(...list.map(x=>x.id)) + 1 : 1;
    setList(s => [...s, { id, name: form.name, wkt: form.wkt }]);
    setForm({ name: "", wkt: "" });
  };
  const onDelete = (id) => setList(s => s.filter(x=>x.id !== id));

  // --- Styles (minimal, gömülü) ---
  const S = {
    page: { minHeight: "100vh", background: "#0f0f10", color: "#e9eef3", fontFamily: "ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica Neue,Arial" },
    container: { position: "relative", height: "calc(100vh - 32px)", margin: 16, borderRadius: 16, border: "1px solid #2a2b30", background: "#0d0e10", overflow: "hidden" },
    map: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#78808a", fontSize: 14 },
    topbarWrap: { position: "absolute", top: 16, left: 16, right: 16, zIndex: 20 },
    topbar: { display: "flex", gap: 8, alignItems: "center", padding: "10px 12px", background: "rgba(0,0,0,.45)", border: "1px solid #2a2b30", borderRadius: 12, backdropFilter: "blur(6px)" },
    title: { fontWeight: 800, letterSpacing: ".2px" },
    btn: { padding: "6px 10px", borderRadius: 10, border: "1px solid #2a2b30", background: "#111316", color: "#e9eef3", cursor: "pointer" },
    btnActive: { background: "#7c9cff", color: "#0b0f16", borderColor: "transparent", fontWeight: 700 },
    side: { position: "absolute", top: 16, right: 16, zIndex: 20, transition: "transform .2s ease, opacity .2s ease" },
    sideHidden: { opacity: 0, transform: "translateX(8px)", pointerEvents: "none" },
    sideCard: { width: 360, maxHeight: "calc(100vh - 32px)", display: "flex", flexDirection: "column", background: "rgba(26,27,30,.92)", border: "1px solid #2a2b30", borderRadius: 14, boxShadow: "0 10px 30px rgba(0,0,0,.35)", overflow: "hidden" },
    sideHead: { padding: "10px 12px", borderBottom: "1px solid #2a2b30", fontWeight: 600 },
    sideBody: { padding: 12, overflow: "auto" },
    acc: { border: "1px solid #2a2b30", borderRadius: 12, overflow: "hidden", background: "#141519", marginTop: 10 },
    accHead: { width: "100%", textAlign: "left", background: "#161820", color: "#e9eef3", padding: "10px 12px", border: 0, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" },
    accBody: { padding: "10px 12px", borderTop: "1px solid #2a2b30" },
    label: { fontSize: 12, color: "#9aa0a6", marginBottom: 6 },
    input: { width: "100%", background: "#131316", color: "#e9eef3", border: "1px solid #2a2b30", borderRadius: 10, padding: "10px 12px", outline: "none" },
    textarea: { width: "100%", minHeight: 90, resize: "vertical", background: "#131316", color: "#e9eef3", border: "1px solid #2a2b30", borderRadius: 10, padding: "10px 12px", outline: "none" },
    row: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "10px 12px", border: "1px solid #2a2b30", borderRadius: 12, background: "#141519" },
    metaName: { fontWeight: 600 },
    metaWkt: { fontSize: 12, color: "#9aa0a6", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 230 }
  };

  // küçük yardımcı (buton compose)
  const Btn = ({ active, children, ...rest }) => (
    <button {...rest} style={{ ...S.btn, ...(active ? S.btnActive : null) }}>{children}</button>
  );

  return (
    <div style={S.page}>
      <div style={S.container}>
        {/* HARİTA YERİ (şimdilik placeholder) */}
        <div style={S.map}>[ Harita Alanı – MapView buraya gelecek ]</div>

        {/* NAVBAR OVERLAY */}
        <div style={S.topbarWrap}>
          <div style={S.topbar}>
            <div style={S.title}>Başarsoft Harita Projesi</div>

            <Btn active={drawMode==="Point"} onClick={()=>setDrawMode("Point")}>Nokta</Btn>
            <Btn active={drawMode==="LineString"} onClick={()=>setDrawMode("LineString")}>LineString</Btn>
            <Btn active={drawMode==="Polygon"} onClick={()=>setDrawMode("Polygon")}>Poligon</Btn>
            <Btn onClick={()=>setDrawMode(null)}>Bitir</Btn>

            <div style={{ flex: 1 }} />
            <Btn onClick={()=>alert("Haritayı Yenile (mock)")}>Haritayı Yenile</Btn>
            <Btn onClick={()=>setPanelOpen(v=>!v)}>{panelOpen ? "Paneli Gizle" : "Paneli Göster"}</Btn>
          </div>
        </div>

        {/* SAĞ PANEL */}
        <div style={{ ...S.side, ...(panelOpen ? null : S.sideHidden) }}>
          <div style={S.sideCard}>
            <div style={S.sideHead}>İşlemler</div>
            <div style={S.sideBody}>
              {/* Yeni Ekle */}
              <div style={{ ...S.acc, marginTop: 0 }}>
                <button style={S.accHead} onClick={()=>setAccAddOpen(o=>!o)}>
                  <span>Yeni Geometri Ekle</span>
                  <span style={{ opacity: .7 }}>{accAddOpen ? "–" : "+"}</span>
                </button>
                {accAddOpen && (
                  <div style={S.accBody}>
                    <div style={S.label}>Reklam / Ad</div>
                    <input style={S.input} value={form.name} onChange={e=>setForm(f=>({ ...f, name: e.target.value }))}/>
                    <div style={{ ...S.label, marginTop: 10 }}>WKT</div>
                    <textarea style={S.textarea} value={form.wkt} onChange={e=>setForm(f=>({ ...f, wkt: e.target.value }))}/>
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <Btn onClick={()=>setForm({ name: "", wkt: "" })}>Temizle</Btn>
                      <div style={{ flex: 1 }} />
                      <Btn onClick={onAdd}>Ekle</Btn>
                    </div>
                    <div style={{ fontSize: 11, color: "#9aa0a6", border: "1px dashed #2a2b30", padding: "2px 6px", borderRadius: 999, display: "inline-block", marginTop: 8 }}>EPSG:4326 (lon lat)</div>
                  </div>
                )}
              </div>

              {/* Kayıtlar */}
              <div style={S.acc}>
                <button style={S.accHead} onClick={()=>setAccListOpen(o=>!o)}>
                  <span>Kayıtlar</span>
                  <span style={{ opacity: .7 }}>{accListOpen ? "–" : "+"}</span>
                </button>
                {accListOpen && (
                  <div style={S.accBody}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: "40vh", overflow: "auto" }}>
                      {list.map(it => (
                        <div key={it.id} style={S.row}>
                          <div>
                            <div style={S.metaName}>#{it.id} — {it.name}</div>
                            <div style={S.metaWkt} title={it.wkt}>{it.wkt}</div>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <Btn onClick={()=>alert(`Düzenle: ${it.name} (id=${it.id})`)}>Düzenle</Btn>
                            <Btn onClick={()=>onDelete(it.id)}>Sil</Btn>
                          </div>
                        </div>
                      ))}
                      {!list.length && <div style={{ fontSize: 12, color: "#9aa0a6" }}>Henüz kayıt yok</div>}
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
