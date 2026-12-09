/* TAWQ map: MapLibre GL with bundled relief imagery, ETOPO terrain, coast (OSM land polygons), borders, provinces, roads and place labels. */
{
const T = window.TAWQ;
const BASE = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
const BOUNDS = [[33.5, 12], [57, 33]];
T.KSA_BOUNDS = [[34.4, 16.2], [55.8, 32.3]];
const geo = {};
const loadJSON = (n) => (geo[n] = geo[n] || fetch('data/' + n + '.json').then((r) => r.json()).catch(() => null));
T.MapStyles = {
  dark: { img: 'basemap_dark.jpg', land: '#123049', bg: '#061826', coast: '#58C9F3', coastW: 0.9, border: '#BDE5FF', prov: '#2FA0C6', road: '#2FA0C6', roadMinor: '#1C4E75', lbl: 'lbl-dark', sky: '#0b2a40', horizon: '#1C4E75' },
  light: { img: 'basemap.jpg', land: '#efe6d3', bg: '#9cc9e3', coast: '#1C4E75', coastW: 0.8, border: '#1C4E75', prov: '#2FA0C6', road: '#c98a2b', roadMinor: '#ffffff', lbl: 'lbl-light', sky: '#BDE5FF', horizon: '#eaf6ff' }
};
T.makeMap = (container, opts = {}) => {
  const st = T.MapStyles[opts.theme || 'dark'];
  const imgSet = opts.imagery === 'natural' ? 'sat' : opts.imagery === 'night' ? 'night' : (opts.theme === 'light' ? 'sat' : 'night');
  const map = new maplibregl.Map({
    container, attributionControl: false, maxBounds: [[28, 8], [62, 36]], minZoom: 3.6, maxZoom: opts.real ? 18.5 : 16.5,
    center: opts.center || [45.2, 23.9], zoom: opts.zoom || 4.6, pitch: opts.pitch ?? 0, bearing: opts.bearing ?? 0, maxPitch: 78,
    dragRotate: opts.rotate !== false, pitchWithRotate: opts.rotate !== false, touchPitch: opts.rotate !== false, cooperativeGestures: false,
    style: {
      version: 8,
      sources: {
        img: { type: 'raster', tiles: [BASE + 'tiles/' + imgSet + '/{z}/{x}/{y}.jpg'], tileSize: 256, minzoom: 3, maxzoom: 7, bounds: [BOUNDS[0][0], BOUNDS[0][1], BOUNDS[1][0], BOUNDS[1][1]] },
        dem: { type: 'raster-dem', tiles: [BASE + 'dem/{z}/{x}/{y}.png'], tileSize: 256, minzoom: 3, maxzoom: 6, encoding: 'mapbox', bounds: [BOUNDS[0][0], BOUNDS[0][1], BOUNDS[1][0], BOUNDS[1][1]] },
        ...(opts.real ? {
          esri: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19 },
          esriLbl: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19 }
        } : {}),
        hs: { type: 'raster-dem', tiles: [BASE + 'dem/{z}/{x}/{y}.png'], tileSize: 256, minzoom: 3, maxzoom: 6, encoding: 'mapbox', bounds: [BOUNDS[0][0], BOUNDS[0][1], BOUNDS[1][0], BOUNDS[1][1]] }
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': st.bg } },
        { id: 'img', type: 'raster', source: 'img', paint: { 'raster-fade-duration': 0, 'raster-resampling': 'linear' } },
        { id: 'hill', type: 'hillshade', source: 'hs', paint: { 'hillshade-exaggeration': opts.theme === 'light' ? 0.25 : 0.35, 'hillshade-shadow-color': '#061826', 'hillshade-highlight-color': opts.theme === 'light' ? '#ffffff' : '#58C9F3', 'hillshade-accent-color': '#1C4E75' } },
        ...(opts.real ? [{ id: 'esri', type: 'raster', source: 'esri', paint: { 'raster-fade-duration': 150 } }, { id: 'esriLbl', type: 'raster', source: 'esriLbl', paint: { 'raster-fade-duration': 150 } }] : [])
      ]
    }
  });
  if (opts.attrib !== false) map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: opts.real ? 'Imagery & labels © Esri, Maxar, Earthstar Geographics, GIS User Community' : 'Imagery: Natural Earth · Terrain: NOAA ETOPO · Coast © OpenStreetMap contributors · Places: Natural Earth, GeoNames' }), 'bottom-right');
  if (opts.nav !== false) map.addControl(new maplibregl.NavigationControl({ visualizePitch: true, showCompass: true }), opts.navPos || 'top-left');
  if (opts.scale !== false) map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
  map.on('load', async () => {
    try { map.setSky({ 'sky-color': st.sky, 'horizon-color': st.horizon, 'fog-color': st.bg, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.4 }); } catch (e) { /* older engines */ }
    if (opts.terrain) T.setTerrain(map, true);
    if (opts.real) { map.fire('tawq:ready'); return; }
    const [coast, borders, prov, roads, land] = await Promise.all(['coast', 'borders', 'provinces', 'roads', 'land'].map(loadJSON));
    if (!map.getStyle()) return;
    if (land) { map.addSource('land', { type: 'geojson', data: land, tolerance: 0.25 }); map.addLayer({ id: 'land', type: 'fill', source: 'land', minzoom: 7.5, paint: { 'fill-color': st.land, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 7.5, 0, 9, opts.theme === 'light' ? 0.9 : 0.85] } }); }
    if (roads) { map.addSource('roads', { type: 'geojson', data: roads }); map.addLayer({ id: 'roads-minor', type: 'line', source: 'roads', minzoom: 7, filter: ['==', ['get', 'k'], 2], paint: { 'line-color': st.roadMinor, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.5, 12, 2], 'line-opacity': 0.7 } }); map.addLayer({ id: 'roads-major', type: 'line', source: 'roads', minzoom: 5, filter: ['==', ['get', 'k'], 1], paint: { 'line-color': st.road, 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.6, 12, 3], 'line-opacity': 0.8 } }); }
    if (prov) { map.addSource('prov', { type: 'geojson', data: prov.lines }); map.addLayer({ id: 'prov', type: 'line', source: 'prov', paint: { 'line-color': st.prov, 'line-width': 0.8, 'line-dasharray': [3, 3], 'line-opacity': 0.55 } }); }
    if (borders) { map.addSource('borders', { type: 'geojson', data: borders }); map.addLayer({ id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': st.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1, 10, 2.2], 'line-opacity': 0.75 } }); }
    if (coast) { map.addSource('coast', { type: 'geojson', data: coast, tolerance: 0.2 }); map.addLayer({ id: 'coast', type: 'line', source: 'coast', paint: { 'line-color': st.coast, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.5, 10, st.coastW + 0.6, 14, 2], 'line-opacity': 0.85 } }); }
    map._tawqProv = prov;
    map.getContainer().querySelectorAll('.maplibregl-compact-show').forEach((e) => e.classList.remove('maplibregl-compact-show'));
    T.mountLabels(map, st, prov);
    map.fire('tawq:ready');
  });
  return map;
};
T.setTerrain = (map, on, ex = 1.8) => { try { map.setTerrain(on ? { source: 'dem', exaggeration: ex } : null); } catch (e) { /* ignore */ } };
T.setImagery = (map, which) => { const s = map.getSource('img'); if (s && s.setTiles) s.setTiles([BASE + 'tiles/' + (which === 'natural' ? 'sat' : 'night') + '/{z}/{x}/{y}.jpg']); };
T.mountLabels = async (map, st, prov) => {
  const d = await T.loadPlaces();
  let markers = [];
  const ar = () => document.documentElement.lang === 'ar' || (map.getContainer().closest('[lang]') || {}).lang === 'ar';
  const refresh = () => {
    markers.forEach((m) => m.remove()); markers = [];
    const z = map.getZoom(), b = map.getBounds(), shown = [], names = new Set();
    const add = (name, la, lo, cls) => {
      if (!name || !b.contains([lo, la]) || names.has(name.toLowerCase())) return;
      const p = map.project([lo, la]);
      if (shown.some((q) => Math.abs(q.x - p.x) < 84 && Math.abs(q.y - p.y) < 18)) return;
      shown.push(p); names.add(name.toLowerCase());
      const el = document.createElement('div'); el.className = 'map-lbl ' + st.lbl + ' ' + cls; el.innerHTML = '<i></i>'; el.appendChild(document.createTextNode(name));
      markers.push(new maplibregl.Marker({ element: el, anchor: 'left', offset: [-4, 0] }).setLngLat([lo, la]).addTo(map));
    };
    if (z < 6.2 && prov) prov.labels.forEach(([en, a, la, lo]) => add(ar() && a ? a : en, la, lo, 'prov'));
    const minPop = z <= 5 ? 2e6 : z <= 6 ? 4e5 : z <= 7 ? 1e5 : z <= 8 ? 3e4 : z <= 9 ? 8000 : 0;
    d.places.forEach(([n, a, la, lo, pop]) => { if (pop >= minPop) add(ar() && a ? a : n, la, lo, pop > 1e6 ? 'city' : 'town'); });
    if (z >= 7.5) T.SPOTS.forEach(([n, a, la, lo]) => add(ar() ? a : n, la, lo, 'spot'));
    if (z >= 9) { d.ports.forEach(([n, la, lo]) => add(n + ' port', la, lo, 'port')); d.airports.forEach(([n, la, lo]) => add(n, la, lo, 'air')); }
  };
  let tm = null; const later = () => { clearTimeout(tm); tm = setTimeout(refresh, 120); };
  map.on('moveend', later); refresh();
  map._tawqLabels = refresh;
};
T.geoCircle = (lat, lon, r) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [T.circlePoly(lat, lon, r)] } });
T.ensureSource = (map, id, data) => { const s = map.getSource(id); if (s) s.setData(data); else map.addSource(id, { type: 'geojson', data }); };
T.FC = (features) => ({ type: 'FeatureCollection', features });
/* metres → pixels for line widths at a latitude, as a zoom expression */
T.mWidth = (m, lat) => { const mpp0 = 156543.03 * Math.cos((lat * Math.PI) / 180); return ['interpolate', ['exponential', 2], ['zoom'], 8, Math.max(0.5, m / (mpp0 / 256)), 18, Math.max(0.5, m / (mpp0 / 262144))]; };
}
