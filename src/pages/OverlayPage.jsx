// src/pages/OverlayPage.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import AddGeometryForm from "../components/AddGeometryForm";
import UpdateGeometryModal from "../components/UpdateGeometryModal";
import MapView from "../components/MapView";

export default function OverlayPage() {
  // --- state ---
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [drawWkt, setDrawWkt] = useState("");

  const [panelOpen, setPanelOpen] = useState(true);
  const [accAddOpen, setAccAddOpen] = useState(true);
  const [accListOpen, setAccListOpen] = useState(true);
  const [drawingMode, setDrawingMode] = useState(null);

  // Düzenleme modları (sol alt butonlar için)
  const [editMode, setEditMode] = useState(null); // "modify" | "translate" | null

  // filtre + sayfalama
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [total, setTotal] = useState(0);

  // mini toast
  const [toast, setToast] = useState(null);
  const showToast = (text, tone = "ok") => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 2200);
  };

  // onay modalı
  const [confirmBox, setConfirmBox] = useState(null);
  const confirmAsync = (text) =>
    new Promise((resolve) => setConfirmBox({ text, resolve }));

  // --- API: sayfalı liste ---
  const load = async () => {
    setMsg("");
    try {
      // ALL seçiliyken type yollama
      const params = { page, pageSize };
      if (typeFilter && typeFilter !== "ALL") params.type = typeFilter;

      const res = await axios.get("/api/Geometry/GetPaged", { params });
      const raw = (res.data?.data || []).map(r => r?.data ?? r);

      // emniyet: id’ye göre tekilleştir
      const seen = new Set();
      const list = raw.filter(it => {
        const id = it?.id ?? it?.Id;
        if (!id) return true;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      setItems(list);
      setTotal(res.data?.total ?? list.length);
    } catch (e) {
      setMsg(e.message);
    }
  };

  useEffect(() => { load(); }, [typeFilter, page]);

  // CRUD yardımcıları
  const handleDelete = async (id) => {
    const ok = await confirmAsync("Bu kaydı silmek istediğine emin misin?");
    if (!ok) return;
    try {
      const res = await axios.delete(`/api/Geometry/Delete/${id}`);
      if (res.data?.success ?? true) {
        await load();
        showToast("Kayıt silindi");
      } else {
        alert(res.data?.message || "Silme başarısız.");
      }
    } catch (e) { alert(e.message); }
  };

  const handleEdit = (it) => { setEditItem(it); setEditOpen(true); };
  const handleDrawWkt = (wkt) => { setDrawWkt(wkt); };

  // hızlı ekleme (map üzerindeki popup’tan)
  const quickAdd = async (name, wkt) => {
    if (!wkt?.trim()) { showToast("WKT boş", "err"); return false; }
    try {
      await axios.post("/api/Geometry/Add", { name, wkt });
      await load();
      showToast("Yeni geometri eklendi");
      return true;
    } catch (e) {
      showToast(e?.response?.data || e.message, "err");
      return false;
    }
  };

  // Map’te shape değişince/taşınınca backend’e yaz
 const handleGeometryEdited = async (id, newWkt) => {
  // listedeki mevcut kaydı bul → adını koruyacağız
  const curr = items.find(x => (x.id ?? x.Id) === id) || {};
  const name = curr.name ?? curr.Name ?? "";

  if (!name.trim()) {
    showToast("Güncelleme için kayıt adı gerekli. Lütfen önce adı girin.", "err");
    return;
  }

  try {
    // Alan adlarını backend ile birebir (Name/WKT) gönder
    await axios.put(`/api/Geometry/Update/${id}`, { Name: name, WKT: newWkt });
    await load();
    showToast("Geometri güncellendi");
  } catch (e) {
    const msg = e?.response?.data?.message || e?.response?.data || e.message;
    showToast("Güncelleme hatası: " + msg, "err");
  }
};


  // ——— Stil ———
  const S = {
    page:   { position: "fixed", inset: 0, background: "#0f0f10", color: "#e9eef3",
              fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial" },
    map:    { position: "absolute", inset: 0 },
    topbarWrap: { position: "absolute", top: 12, left: 12, right: 12, zIndex: 20 },
    topbar: { display: "flex", gap: 8, alignItems: "center", padding: "10px 12px",
              background: "rgba(0,0,0,.45)", border: "1px solid #2a2b30",
              borderRadius: 12, backdropFilter: "blur(6px)" },
    title:  { fontWeight: 800, letterSpacing: ".2px" },
    btn:    { padding: "6px 10px", borderRadius: 10, border: "1px solid #2a2b30",
              background: "#111316", color: "#e9eef3", cursor: "pointer" },
    btnActive: { background: "#7c9cff", color: "#0b0f16", borderColor: "transparent", fontWeight: 700 },
    side:   { position: "absolute", top: 64, right: 12, zIndex: 20,
              transition: "transform .2s ease, opacity .2s ease" },
    sideHidden: { opacity: 0, transform: "translateX(8px)", pointerEvents: "none" },
    card:   { width: 360, maxHeight: "calc(100vh - 76px)", display: "flex", flexDirection: "column",
              background: "rgba(26,27,30,.92)", border: "1px solid #2a2b30",
              borderRadius: 14, boxShadow: "0 10px 30px rgba(0,0,0,.35)", overflow: "hidden" },
    cardHead: { padding: "10px 12px", borderBottom: "1px solid #2a2b30", fontWeight: 600 },
    cardBody: { padding: 12, overflow: "auto" },
    acc:    { border: "1px solid #2a2b30", borderRadius: 12, overflow: "hidden", background: "#141519", marginTop: 10 },
    accHead:{ width: "100%", textAlign: "left", background: "#161820", color: "#e9eef3",
              padding: "10px 12px", border: 0, cursor: "pointer", display: "flex",
              justifyContent: "space-between", alignItems: "center" },
    accBody:{ padding: "10px 12px", borderTop: "1px solid #2a2b30" },
    listRow:{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8,
              padding: "10px 12px", border: "1px solid #2a2b30", borderRadius: 12, background: "#141519" },
    name:   { fontWeight: 600 },
    wkt:    { fontSize: 12, color: "#9aa0a6", overflow: "hidden", textOverflow: "ellipsis",
              whiteSpace: "nowrap", maxWidth: 230 },
  };
  const Btn = ({ active, children, disabled, ...rest }) =>
    <button {...rest} disabled={disabled} style={{
      ...S.btn, ...(active ? S.btnActive : null),
      opacity: disabled ? .5 : 1, cursor: disabled ? "not-allowed" : "pointer"
    }}>{children}</button>;

  const maxPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div style={S.page}>
      {/* Harita */}
      <div style={S.map}>
        <MapView
          items={items}
          onDrawWkt={handleDrawWkt}
          drawingMode={drawingMode}
          onQuickAdd={quickAdd}
          editMode={editMode}
          onGeometryEdited={handleGeometryEdited}
        />
      </div>

      {/* NAVBAR */}
      <div style={S.topbarWrap}>
        <div style={S.topbar}>
          <div style={S.title}>Başarsoft Harita Projesi</div>

          <Btn active={drawingMode==="Point"}      onClick={()=>setDrawingMode("Point")}>Point</Btn>
          <Btn active={drawingMode==="LineString"} onClick={()=>setDrawingMode("LineString")}>LineString</Btn>
          <Btn active={drawingMode==="Polygon"}    onClick={()=>setDrawingMode("Polygon")}>Polygon</Btn>
          <Btn onClick={()=>setDrawingMode(null)}>Bitir</Btn>

          <div style={{ flex: 1 }} />

          <div style={{ display:"flex", gap:8 }}>
            <Btn onClick={load}>Yenile</Btn>
            <Btn onClick={()=>setPanelOpen(v=>!v)}>{panelOpen ? "Paneli Gizle" : "Paneli Göster"}</Btn>
          </div>
        </div>
      </div>

      {/* SAĞ PANEL */}
      <div style={{ ...S.side, ...(panelOpen ? null : S.sideHidden) }}>
        <div style={S.card}>
          <div style={S.cardHead}>İşlemler</div>
          <div style={S.cardBody}>

            {/* Yeni Ekle */}
            <div style={{ ...S.acc, marginTop: 0 }}>
              <button style={S.accHead} onClick={()=>setAccAddOpen(o=>!o)}>
                <span>Yeni Geometri Ekle</span>
                <span style={{opacity:.7}}>{accAddOpen ? "–" : "+"}</span>
              </button>
              {accAddOpen && (
                <div style={S.accBody}>
                  <AddGeometryForm onAdded={load} prefillWkt={drawWkt} />
                  <div style={{ fontSize: 11, color: "#9aa0a6",
                    border: "1px dashed #2a2b30", padding: "2px 6px",
                    borderRadius: 999, display: "inline-block", marginTop: 8 }}>
                    EPSG:4326 (lon lat)
                  </div>
                </div>
              )}
            </div>

            {/* Kayıtlar */}
            <div style={S.acc}>
              <button style={S.accHead} onClick={()=>setAccListOpen(o=>!o)}>
                <span>Kayıtlar</span>
                <span style={{opacity:.7}}>{accListOpen ? "–" : "+"}</span>
              </button>
              {accListOpen && (
                <div style={S.accBody}>
                  {/* Tür filtreleri */}
                  <div style={{display:"flex", gap:8, marginBottom:12, flexWrap:"wrap"}}>
                    <Btn active={typeFilter==="ALL"}        onClick={()=>{ setPage(1); setTypeFilter("ALL"); }}>ALL</Btn>
                    <Btn active={typeFilter==="Point"}      onClick={()=>{ setPage(1); setTypeFilter("Point"); }}>Point</Btn>
                    <Btn active={typeFilter==="LineString"} onClick={()=>{ setPage(1); setTypeFilter("LineString"); }}>LineString</Btn>
                    <Btn active={typeFilter==="Polygon"}    onClick={()=>{ setPage(1); setTypeFilter("Polygon"); }}>Polygon</Btn>
                  </div>

                  {/* Liste */}
                  <div style={{ display:"flex", flexDirection:"column", gap:10, maxHeight:"40vh", overflow:"auto" }}>
                    {items.map(it => (
                      <div key={it.id ?? it.Id} style={S.listRow}>
                        <div>
                          <div style={S.name}>#{it.id ?? it.Id} — {it.name ?? it.Name}</div>
                          <div style={S.wkt} title={it.wkt ?? it.Wkt}>{it.wkt ?? it.Wkt}</div>
                          {(it.type ?? it.Type) && (
                            <div style={{fontSize:11, opacity:.7, marginTop:4}}>Tür: {it.type ?? it.Type}</div>
                          )}
                        </div>
                        <div style={{ display:"flex", gap:8 }}>
                          <Btn onClick={()=>handleEdit(it)}>Düzenle</Btn>
                          <Btn onClick={()=>handleDelete(it.id ?? it.Id)}>Sil</Btn>
                        </div>
                      </div>
                    ))}
                    {!items.length && <div style={{ fontSize:12, color:"#9aa0a6" }}>Henüz kayıt yok</div>}
                  </div>

                  {/* Sayfalama */}
                  <div style={{display:"flex", gap:8, alignItems:"center", marginTop:10, justifyContent:"center"}}>
                    <Btn onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}>Önceki</Btn>
                    <span style={{opacity:.85, fontSize:12}}>
                      Sayfa {page} / {Math.max(1, Math.ceil((total ?? 0) / pageSize))}
                    </span>
                    <Btn onClick={()=>setPage(p=>Math.min(Math.max(1, Math.ceil((total ?? 0)/pageSize)), p+1))}>
                      Sonraki
                    </Btn>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* SOL ALT BUTONLAR: Modify / Translate / Bitir */}
      <div style={{
        position:"absolute", left:12, bottom:12, zIndex:1000,
        display:"flex", gap:8
      }}>
        <Btn active={editMode==="modify"} onClick={()=>setEditMode("modify")}>Şekil Güncelle</Btn>
        <Btn active={editMode==="translate"} onClick={()=>setEditMode("translate")}>Taşı</Btn>
        <Btn onClick={()=>setEditMode(null)} style={{background:"#ef4444", color:"#fff"}}>Bitir</Btn>
      </div>

      {/* Update Modal */}
      <UpdateGeometryModal
        open={editOpen}
        item={editItem}
        onClose={()=>setEditOpen(false)}
        onUpdated={load}
      />

      {/* Onay Modalı */}
      {confirmBox && (
        <div style={{
          position:"fixed", inset:0, background:"rgba(0,0,0,.45)",
          display:"grid", placeItems:"center", zIndex:1100
        }}>
          <div style={{
            width:420, maxWidth:"92vw", background:"#1a1b1e", color:"#e9eef3",
            border:"1px solid #2a2b30", borderRadius:14, padding:16,
            boxShadow:"0 10px 30px rgba(0,0,0,.35)"
          }}>
            <div style={{fontSize:16, fontWeight:700, marginBottom:8}}>Onay gerekiyor</div>
            <div style={{opacity:.9, marginBottom:16}}>{confirmBox.text}</div>
            <div style={{display:"flex", gap:8, justifyContent:"flex-end"}}>
              <button
                style={S.btn}
                onClick={()=>{ confirmBox.resolve(false); setConfirmBox(null); }}
              >
                İptal
              </button>
              <button
                style={{...S.btn, ...S.btnActive}}
                onClick={()=>{ confirmBox.resolve(true); setConfirmBox(null); }}
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div style={{
          position:"fixed", left:"50%", top:16, transform:"translateX(-50%)",
          background: toast.tone==="err" ? "#ff4d4f" : "#16a34a",
          color:"#0b0f16", padding:"8px 12px", borderRadius:10, fontWeight:700, zIndex:1200
        }}>
          {toast.text}
        </div>
      )}

      {/* Hata mesajı */}
      {msg && <div style={{ position:"absolute", left:12, bottom:56, color:"crimson" }}>{msg}</div>}
    </div>
  );
}
