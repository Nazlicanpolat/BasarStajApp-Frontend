// src/components/UpdateGeometryModal.jsx
import { useEffect, useState } from "react";

export default function UpdateGeometryModal({ open, onClose, item, onUpdated }) {
  const [name, setName] = useState("");
  const [wkt, setWkt] = useState("");

  useEffect(()=>{
    setName(item?.name ?? "");
    setWkt(item?.wkt ?? "");
  }, [item]);

  if (!open || !item) return null;

  const save = async () => {
    try {
      const res = await fetch(`/api/Geometry/Update/${item.id}`, {
        method:"PUT",
        headers:{ "Content-Type": "application/json" },
        body: JSON.stringify({ name, wkt })
      });
      if (!res.ok) throw new Error(await res.text());
      onUpdated?.();
      onClose?.();
    } catch (e) {
      alert(e.message || "Güncelleme hatası");
    }
  };

  return (
    <div style={{
      position:"fixed", inset:0, background:"rgba(0,0,0,.45)", display:"flex",
      alignItems:"center", justifyContent:"center", zIndex:50
    }}>
      <div style={{ width:520, maxWidth:"94vw", background:"#1a1b1e", color:"#e9eef3",
        border:"1px solid #2a2b30", borderRadius:16, padding:16 }}>
        <div style={{fontSize:18, fontWeight:700, marginBottom:8}}>Geometriyi Güncelle</div>
        <div className="label">Ad</div>
        <input className="input" value={name} onChange={e=>setName(e.target.value)} />
        <div className="label" style={{marginTop:10}}>WKT</div>
        <textarea className="textarea" rows={5} value={wkt} onChange={e=>setWkt(e.target.value)} />
        <div style={{display:"flex", gap:8, justifyContent:"flex-end", marginTop:12}}>
          <button className="button" onClick={onClose}>Vazgeç</button>
          <button className="button primary" onClick={save}>Kaydet</button>
        </div>
      </div>
    </div>
  );
}
