import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Globe, Layers, Loader2, MapPin } from 'lucide-react';
import { fetchNhleFeatureGeoJson } from '../services/nhleClient';
import { osGridRefToLatLng } from '../utils/osGrid';

const ARCGIS_BASEMAPS = {
  imagery: {
    label: 'Sat',
    title: 'ArcGIS World Imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri, Historic England NHLE',
  },
  topo: {
    label: 'Topo',
    title: 'ArcGIS World Topographic Map',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri, Historic England NHLE',
  },
  dark: {
    label: 'Dark',
    title: 'ArcGIS Dark Gray Canvas',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri, Historic England NHLE',
  },
};

export function ArcGisGeoJsonMap({
  item,
  accentHex = '#0284c7',
  compact = false,
  darkMode = false,
  className = '',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const geoLayerRef = useRef(null);

  const [basemapKey, setBasemapKey] = useState(compact ? 'imagery' : 'imagery');
  const [status, setStatus] = useState('loading'); // 'loading' | 'geojson' | 'uploaded' | 'osgrid' | 'unavailable'
  const [geomLabel, setGeomLabel] = useState('Fetching NHLE GeoJSON…');

  // Initialize Leaflet instance
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const fallbackCoord = osGridRefToLatLng(item?.gridRef) || { lat: 52.5, lng: -1.5 };

    const map = L.map(el, {
      center: [fallbackCoord.lat, fallbackCoord.lng],
      zoom: compact ? 15 : 16,
      zoomControl: !compact,
      attributionControl: !compact,
      scrollWheelZoom: !compact,
      dragging: true,
      doubleClickZoom: true,
    });

    const bm = ARCGIS_BASEMAPS[basemapKey] || ARCGIS_BASEMAPS.imagery;
    const tiles = L.tileLayer(bm.url, {
      attribution: bm.attribution,
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tiles;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      geoLayerRef.current = null;
    };
  }, [compact]);

  // Switch ArcGIS basemap layer smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const bm = ARCGIS_BASEMAPS[basemapKey] || ARCGIS_BASEMAPS.imagery;
    tileLayerRef.current = L.tileLayer(bm.url, {
      attribution: bm.attribution,
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(map);
  }, [basemapKey]);

  // Load live NHLE ArcGIS GeoJSON (or embedded uploaded GeoJSON) for the active item
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !item) return;

    const controller = new AbortController();
    setStatus('loading');
    setGeomLabel('Querying NHLE ArcGIS…');

    const clearGeoLayer = () => {
      if (geoLayerRef.current) {
        map.removeLayer(geoLayerRef.current);
        geoLayerRef.current = null;
      }
    };

    const renderGeoJsonOnMap = (geojsonObj, badgeText, nextStatus) => {
      clearGeoLayer();
      const layer = L.geoJSON(geojsonObj, {
        style: () => ({
          color: accentHex,
          weight: compact ? 2.5 : 3,
          opacity: 0.98,
          fillColor: accentHex,
          fillOpacity: 0.28,
        }),
        pointToLayer: (_feature, latlng) =>
          L.circleMarker(latlng, {
            radius: compact ? 6 : 8,
            color: '#ffffff',
            weight: 2.5,
            fillColor: accentHex,
            fillOpacity: 0.95,
          }),
      }).addTo(map);

      geoLayerRef.current = layer;

      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
          map.setView(bounds.getCenter(), compact ? 15 : 16, { animate: false });
        } else {
          map.fitBounds(bounds, {
            padding: compact ? [14, 14] : [28, 28],
            maxZoom: compact ? 16 : 17,
            animate: false,
          });
        }
      }

      setStatus(nextStatus);
      setGeomLabel(badgeText);
    };

    // Place instant OS Grid Reference marker while live NHLE GeoJSON polygon loads
    const osCoord = osGridRefToLatLng(item.gridRef);
    if (item.geometry) {
      renderGeoJsonOnMap(
        { type: 'Feature', properties: { name: item.name }, geometry: item.geometry },
        `GeoJSON ${item.geometry.type}`,
        'uploaded'
      );
      return () => controller.abort();
    }

    if (osCoord) {
      clearGeoLayer();
      const tempPin = L.circleMarker([osCoord.lat, osCoord.lng], {
        radius: compact ? 5.5 : 7.5,
        color: '#ffffff',
        weight: 2,
        fillColor: accentHex,
        fillOpacity: 0.9,
      }).addTo(map);
      geoLayerRef.current = tempPin;
      map.setView([osCoord.lat, osCoord.lng], compact ? 15 : 16, { animate: false });
    }

    fetchNhleFeatureGeoJson(item.listEntry, item.designation, {
      signal: controller.signal,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        if (result?.geojson) {
          renderGeoJsonOnMap(
            result.geojson,
            `NHLE ${result.geometryType}`,
            'geojson'
          );
        } else if (osCoord) {
          setStatus('osgrid');
          setGeomLabel(`OS Grid (${item.gridRef})`);
        } else {
          setStatus('unavailable');
          setGeomLabel('No geometry');
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        if (osCoord) {
          setStatus('osgrid');
          setGeomLabel(`OS Grid (${item.gridRef})`);
        } else {
          setStatus('unavailable');
          setGeomLabel('Offline');
        }
      });

    return () => controller.abort();
  }, [item?.listEntry, item?.gridRef, item?.designation, accentHex, compact]);

  // Ensure Leaflet measures correctly if container animates/resizes
  useEffect(() => {
    const timer = setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 120);
    return () => clearTimeout(timer);
  }, [compact, item?.listEntry, darkMode]);

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-slate-300/80 bg-slate-900 dark:border-slate-700/80 ${className}`}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div
        ref={containerRef}
        className={`w-full ${compact ? 'h-full min-h-[118px]' : 'h-56'}`}
      />

      {/* Top-Left Live GeoJSON Status Pill */}
      <div className="pointer-events-none absolute left-1.5 top-1.5 z-[400] flex items-center gap-1 rounded-full bg-slate-950/75 px-2 py-0.5 text-[9.5px] font-semibold text-white backdrop-blur-md shadow">
        {status === 'loading' ? (
          <Loader2 className="h-2.5 w-2.5 animate-spin text-sky-400" />
        ) : status === 'geojson' || status === 'uploaded' ? (
          <Globe className="h-2.5 w-2.5 text-emerald-400" />
        ) : (
          <MapPin className="h-2.5 w-2.5 text-amber-400" />
        )}
        <span className="max-w-[130px] truncate font-mono">{geomLabel}</span>
      </div>

      {/* Bottom-Left Basemap Switcher (ArcGIS Sat / Topo / Dark) */}
      <div className="absolute bottom-1.5 left-1.5 z-[400] inline-flex items-center gap-0.5 rounded-md bg-slate-950/75 p-0.5 backdrop-blur-md shadow">
        <Layers className="mx-1 h-2.5 w-2.5 text-slate-300" />
        {Object.entries(ARCGIS_BASEMAPS).map(([key, bm]) => (
          <button
            key={key}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBasemapKey(key);
            }}
            title={bm.title}
            className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold transition ${
              basemapKey === key
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-white/15 hover:text-white'
            }`}
          >
            {bm.label}
          </button>
        ))}
      </div>
    </div>
  );
}
