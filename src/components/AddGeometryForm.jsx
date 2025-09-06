// src/components/AddGeometryForm.jsx
import { useEffect, useState } from "react";
import axios from "axios";

export default function AddGeometryForm({ onAdded, prefillWkt, onNameChange }) {
  const [name, setName] = useState("");
  const [wkt, setWkt] = useState("");

  useEffect(() => {
    if (prefillWkt) setWkt(prefillWkt);
  }, [prefillWkt]);

  const submit = async (e) => {
    e.preventDefault();
    if (!wkt?.trim()) { alert("WKT boş olamaz"); return; }
    try {
      await axios.post("/api/Geometry/Add", { name, wkt });
      setName(""); setWkt("");
      onAdded?.();
      onNameChange?.("");
    } catch (err) {
      alert(err?.response?.data ?? err.message);
    }
  };

  return (
    <form onSubmit={submit} style={{ display:"grid", gap:8 }}>
      <label className="label">Ad</label>
      <input
        value={name}
        onChange={e => { setName(e.target.value); onNameChange?.(e.target.value); }}
        className="input"
      />

      <label className="label" style={{marginTop:4}}>WKT</label>
      <textarea
        value={wkt}
        onChange={e => setWkt(e.target.value)}
        className="textarea"
        rows={4}
      />

      <button type="submit" className="button primary" style={{marginTop:8}}>Ekle</button>
    </form>
  );
}
