// src/components/MapView.jsx
import { useEffect, useRef } from "react";
import "ol/ol.css";

import Map from "ol/Map";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import OSM from "ol/source/OSM";

import VectorSource from "ol/source/Vector";
import VectorLayer from "ol/layer/Vector";

import { Style, Stroke, Fill, Circle as CircleStyle } from "ol/style";
import Overlay from "ol/Overlay";
import WKT from "ol/format/WKT";
import { Draw, Modify, Translate } from "ol/interaction";   // ⬅️ eklendi
import { fromLonLat } from "ol/proj";

const featureStyle = new Style({
  image: new CircleStyle({
    radius: 5,
    fill: new Fill({ color: "rgba(255,255,255,0.9)" }),
    stroke: new Stroke({ color: "#111", width: 1 }),
  }),
  stroke: new Stroke({ color: "#3b82f6", width: 2 }),
  fill: new Fill({ color: "rgba(59,130,246,0.15)" }),
});

export default function MapView({
  items = [],            // [{id,name,wkt}]
  drawingMode = null,    // "Point" | "LineString" | "Polygon" | null
  onDrawWkt,             // (wkt:string) => void
  onQuickAdd,            // (name,wkt) => Promise<boolean>
  pendingName,           // opsiyonel; ad ön-dolgu
  editMode = null,       // "modify" | "translate" | null   ⬅️ eklendi
  onGeometryEdited,      // (id,newWkt) => void             ⬅️ eklendi
}) {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const vsrcRef = useRef(null);
  const drawRef = useRef(null);

  // Modify/Translate refs ⬇️
  const modifyRef = useRef(null);
  const translateRef = useRef(null);

  // Bilgi popup (tıklama)
  const infoOverlayRef = useRef(null);
  const infoPopupElRef = useRef(null);

  // Hızlı ekleme popup
  const formOverlayRef = useRef(null);
  const formElRef = useRef(null);

  const wktFmt = useRef(new WKT());

  // --- INIT ---
  useEffect(() => {
    if (mapEl.current) mapEl.current.innerHTML = "";

    const base = new TileLayer({ source: new OSM() });
    const vsrc = new VectorSource();
    const vlay = new VectorLayer({ source: vsrc, style: featureStyle });

    // Bilgi popup
    const infoEl = document.createElement("div");
    infoPopupElRef.current = infoEl;
    const infoOverlay = new Overlay({
      element: infoEl,
      offset: [0, -10],
      positioning: "bottom-center",
      stopEvent: false,
    });

    // Hızlı ekleme form popup
    const formEl = document.createElement("div");
    formElRef.current = formEl;
    const formOverlay = new Overlay({
      element: formEl,
      offset: [0, -10],
      positioning: "bottom-center",
      stopEvent: true,
    });

    const map = new Map({
      target: mapEl.current,
      layers: [base, vlay],
      overlays: [infoOverlay, formOverlay],
      view: new View({ center: fromLonLat([35.2433, 38.9637]), zoom: 5 }),
    });

    // feature tıklama → bilgi popup
    map.on("singleclick", (evt) => {
      infoOverlay.setPosition(undefined);
      const f = map.forEachFeatureAtPixel(evt.pixel, (x) => x);
      if (!f) return;
      const name = f.get("name") ?? "(adsız)";
      const rawWkt = f.get("rawWkt") ?? "";
      const g = f.getGeometry();
      const type = g?.getType?.();
      let extra = "";
      if (type === "Polygon") {
        const coords = g.getCoordinates()?.[0] ?? [];
        const count = Math.max(coords.length - 1, 0);
        extra = ` • Nokta: ${count}`;
      }
      infoEl.style.cssText =
        "padding:8px 10px;background:#fff;border:1px solid #ccc;border-radius:10px;box-shadow:0 10px 24px rgba(0,0,0,.25);max-width:360px;font:12px/1.35 system-ui,Segoe UI,Roboto,Arial;color:#111";
      infoEl.innerHTML =
        `<div style="font-weight:700;margin-bottom:4px">${name}</div>
         <div style="opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${rawWkt}</div>
         <div style="opacity:.7;margin-top:2px">${type || ""}${extra}</div>`;
      infoOverlay.setPosition(evt.coordinate);
    });

    mapRef.current = map;
    vsrcRef.current = vsrc;
    infoOverlayRef.current = infoOverlay;
    formOverlayRef.current = formOverlay;

    return () => {
      try {
        if (drawRef.current) { map.removeInteraction(drawRef.current); drawRef.current = null; }
        if (modifyRef.current) { map.removeInteraction(modifyRef.current); modifyRef.current = null; }
        if (translateRef.current) { map.removeInteraction(translateRef.current); translateRef.current = null; }

        map.setTarget(null);
        vsrc.clear();
        if (mapEl.current) mapEl.current.innerHTML = "";
      } catch {}
      mapRef.current = null;
      vsrcRef.current = null;
      infoOverlayRef.current = null;
      formOverlayRef.current = null;
      infoPopupElRef.current = null;
      formElRef.current = null;
    };
  }, []);

  // --- drawingMode: Draw interaction ekle/çıkar ---
  useEffect(() => {
    const map = mapRef.current;
    const vsrc = vsrcRef.current;
    if (!map || !vsrc) return;

    if (drawRef.current) {
      map.removeInteraction(drawRef.current);
      drawRef.current = null;
    }
    if (!drawingMode) return;

    const d = new Draw({ source: vsrc, type: drawingMode });
    d.on("drawend", (evt) => {
      const geom = evt.feature.getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
      const wkt = wktFmt.current.writeGeometry(geom);

      // dışarı bildir → sağ formda WKT doldurulsun
      onDrawWkt?.(wkt);

      // ---- Harita üstü hızlı ekleme formu ----
      if (!formOverlayRef.current || !formElRef.current) return;
      const defaultName = (pendingName && pendingName.trim()) ? pendingName : "";

      formElRef.current.innerHTML = `
        <div style="
          padding:12px;background:#1a1b1e;color:#e9eef3;
          border:1px solid #2a2b30;border-radius:12px;
          box-shadow:0 10px 24px rgba(0,0,0,.35);min-width:280px;max-width:380px
        ">
          <div style="font-weight:700;margin-bottom:8px">Yeni Geometri Ekle</div>
          <label style="display:block;font-size:12px;opacity:.8">Ad</label>
          <input id="qgName" value="${defaultName.replaceAll('"','&quot;')}" style="
            width:100%;margin-top:4px;background:#111316;color:#e9eef3;
            border:1px solid #2a2b30;border-radius:8px;padding:8px
          "/>
          <label style="display:block;font-size:12px;opacity:.8;margin-top:8px">WKT</label>
          <textarea id="qgWkt" rows="4" style="
            width:100%;margin-top:4px;background:#111316;color:#e9eef3;
            border:1px solid #2a2b30;border-radius:8px;padding:8px
          ">${wkt}</textarea>
          <div style="display:flex;gap:8;justify-content:flex-end;margin-top:10px">
            <button id="qgCancel" style="padding:8px 12px;border-radius:10px;border:1px solid #2a2b30;background:#111316;color:#e9eef3">Vazgeç</button>
            <button id="qgSave" style="padding:8px 12px;border-radius:10px;border:1px solid transparent;background:#3b82f6;color:#0b0f16;font-weight:700">Kaydet</button>
          </div>
        </div>
      `;

      // popup’ı geometrinin uygun bir noktasına yerleştir
      const g = evt.feature.getGeometry();
      let anchor = evt.coordinate;
      try {
        const t = g.getType();
        if (t === "Point") anchor = g.getCoordinates();
        else if (t === "LineString") anchor = g.getLastCoordinate();
        else if (t === "Polygon") anchor = g.getInteriorPoint().getCoordinates();
      } catch {}
      formOverlayRef.current.setPosition(anchor);

      // davranışlar
      const $ = (sel) => formElRef.current.querySelector(sel);
      const btnSave = $("#qgSave");
      const btnCancel = $("#qgCancel");
      const inpName = $("#qgName");
      const taWkt = $("#qgWkt");

      const closeForm = () => formOverlayRef.current.setPosition(undefined);

      btnCancel.onclick = () => {
        // İstersen geçici çizimi sahneden kaldır:
        // vsrc.removeFeature(evt.feature);
        closeForm();
      };

      btnSave.onclick = async () => {
        if (!onQuickAdd) return closeForm();
        btnSave.disabled = true;
        btnSave.textContent = "Kaydediliyor...";
        try {
          const ok = await onQuickAdd(inpName.value, taWkt.value);
          if (ok) closeForm();
        } finally {
          btnSave.disabled = false;
          btnSave.textContent = "Kaydet";
        }
      };
    });

    map.addInteraction(d);
    drawRef.current = d;
  }, [drawingMode, onDrawWkt, onQuickAdd, pendingName]);

  // --- editMode: Modify / Translate interaction ekle/çıkar ---
  useEffect(() => {
    const map = mapRef.current;
    const vsrc = vsrcRef.current;
    if (!map || !vsrc) return;

    // önceki interaction'ları temizle
    if (modifyRef.current) {
      map.removeInteraction(modifyRef.current);
      modifyRef.current = null;
    }
    if (translateRef.current) {
      map.removeInteraction(translateRef.current);
      translateRef.current = null;
    }
    if (!editMode) return;

    if (editMode === "modify") {
      const modify = new Modify({ source: vsrc });
      modify.on("modifyend", (evt) => {
        evt.features.forEach((f) => {
          // WKT'yi EPSG:4326'ya çevirerek yaz
          const geom = f.getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
          const wkt = wktFmt.current.writeGeometry(geom);
          const id = f.get("id");
          onGeometryEdited?.(id, wkt);
        });
      });
      map.addInteraction(modify);
      modifyRef.current = modify;
    }

    if (editMode === "translate") {
      const translate = new Translate({ features: vsrc.getFeaturesCollection() });
      translate.on("translateend", (evt) => {
        evt.features.forEach((f) => {
          const geom = f.getGeometry().clone().transform("EPSG:3857", "EPSG:4326");
          const wkt = wktFmt.current.writeGeometry(geom);
          const id = f.get("id");
          onGeometryEdited?.(id, wkt);
        });
      });
      map.addInteraction(translate);
      translateRef.current = translate;
    }
  }, [editMode, onGeometryEdited]);

  // --- items → katmanı güncelle ---
  useEffect(() => {
    const map = mapRef.current;
    const vsrc = vsrcRef.current;
    if (!map || !vsrc) return;

    vsrc.clear();
    const proj = map.getView().getProjection();
    items.forEach((it) => {
      const wkt = it?.wkt ?? it?.Wkt;
      if (!wkt) return;
      try {
        const f = wktFmt.current.readFeature(wkt, {
          dataProjection: "EPSG:4326",
          featureProjection: proj,
        });
        // id'yi mutlaka yazalım ki edit sonrası backend'e kimin güncelleneceğini bilelim
        const id = it?.id ?? it?.Id;
        f.setProperties({ id, name: it.name ?? it.Name ?? "", rawWkt: wkt });
        vsrc.addFeature(f);
      } catch (e) {
        console.warn("WKT parse hatası:", wkt, e);
      }
    });
  }, [items]);

  return <div ref={mapEl} style={{ width: "100%", height: "100%" }} />;
}
