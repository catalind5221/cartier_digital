/* WEBGIS CARTIER DIGITAL | GIS-6 | OpenLayers 10.11.0 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const ui = {
    status: $('status'), file: $('geojson-file'), load: $('zoom-data'),
    fit: $('zoom-current'), reset: $('reset-view'),
    osm: $('layer-osm'), buildings: $('layer-buildings'), roads: $('layer-roads'),
    countBuildings: $('count-buildings'), countRoads: $('count-roads'),
    populationTotal: $('population-total'),
    low: $('legend-low'), mid: $('legend-mid'), high: $('legend-high'),
    popup: $('popup'), close: $('popup-closer'), kicker: $('popup-kicker'),
    title: $('popup-title'), primary: $('popup-primary'), unit: $('popup-unit'),
    attributes: $('popup-attributes'), hint: $('popup-hint'),
    coordinates: $('coordinates')
  };

  function status(message, type = '') {
    ui.status.textContent = message;
    ui.status.className = 'status' + (type ? ` ${type}` : '');
    const alert = $('map-error');
    if (alert) {
      alert.hidden = type !== 'error';
      alert.textContent = type === 'error' ? message : '';
    }
  }

  if (!window.ol || !ol.Map || !ol.format || !ol.format.GeoJSON) {
    status('Nu s-a încărcat biblioteca OpenLayers din CDN. Verifică conexiunea la internet.', 'error');
    console.error('WEBGIS GIS-6: biblioteca OpenLayers lipsește.');
    return;
  }

  try {
  const numberRO = new Intl.NumberFormat('ro-RO', {maximumFractionDigits: 0});
  const decimalRO = new Intl.NumberFormat('ro-RO', {maximumFractionDigits: 2});
  const n = (value) => Number.isFinite(Number(value)) && value !== '' && value != null
    ? Number(value) : null;
  const display = (value) => value == null || value === '' ? '—' : String(value);
  const trafficRules = new Map([
    ['primary', 2000], ['secondary', 1000], ['tertiary', 500],
    ['residential', 250], ['unclassified', 250]
  ]);
  const populationColors = [
    'rgba(181,231,219,0.8)',
    'rgba(73,175,173,0.8)',
    'rgba(14,91,108,0.8)'
  ];
  let populationLimits = [35, 87];
  const defaultFile = 'cartier_digital.geojson';
  const defaultUrl = new URL('./' + defaultFile, document.currentScript?.src || document.baseURI);
  let currentFile = defaultFile;
  let popupLocked = false;
  let currentFeature = null;

  const format = new ol.format.GeoJSON(); // Definire unică, înainte de orice readFeatures().
  const osmLayer = new ol.layer.Tile({
    source: new ol.source.OSM(), visible: true, zIndex: 0
  });
  const buildingSource = new ol.source.Vector();
  const roadSource = new ol.source.Vector();

  const buildingStyles = populationColors.map((fillColor) => new ol.style.Style({
    fill: new ol.style.Fill({color: fillColor}),
    stroke: new ol.style.Stroke({color: 'rgba(8,77,84,0.45)', width: 0.65})
  }));
  const roadStyleSettings = new Map([
    [2000, ['#bd643d', 4.6]],
    [1000, ['#d09345', 3.7]],
    [500, ['#896d9f', 2.9]],
    [250, ['#5d8993', 2.25]],
    [50, ['#93a9b0', 1.4]]
  ]);
  const roadStyles = new Map(
    Array.from(roadStyleSettings, ([capacity, config]) => [capacity,
      new ol.style.Style({stroke: new ol.style.Stroke({
        color: config[0], width: config[1], lineCap: 'round', lineJoin: 'round'
      })})
    ])
  );

  function populationClass(value) {
    const x = n(value);
    if (x == null) return 0;
    return x <= populationLimits[0] ? 0 : x <= populationLimits[1] ? 1 : 2;
  }

  const buildingLayer = new ol.layer.Vector({
    source: buildingSource, visible: true, zIndex: 1,
    style: (feature) => buildingStyles[populationClass(feature.get('nr_locuitori'))]
  });
  const roadLayer = new ol.layer.Vector({
    source: roadSource, visible: true, zIndex: 2,
    style: (feature) => {
      const cap = n(feature.get('capacitate_trafic'));
      return roadStyles.get(cap) || roadStyles.get(50);
    }
  });

  const view = new ol.View({
    center: ol.proj.fromLonLat([26.088, 44.4415]),
    zoom: 14, minZoom: 3, maxZoom: 20
  });
  const map = new ol.Map({
    target: 'map',
    layers: [osmLayer, buildingLayer, roadLayer],
    view
  });
  // Păstrăm controalele implicite ale hărții, fără apelul incompatibil.
  map.addControl(new ol.control.ScaleLine({
    units: 'metric', bar: true, text: true
  }));
  requestAnimationFrame(() => map.updateSize());

  const popupOverlay = new ol.Overlay({
    element: ui.popup,
    positioning: 'bottom-center',
    offset: [0, -18],
    stopEvent: false
  });
  map.addOverlay(popupOverlay);

  const appendAttribute = (label, value) => {
    if (value == null || value === '') return;
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = String(value);
    ui.attributes.append(dt, dd);
  };

  function closePopup() {
    popupLocked = false;
    currentFeature = null;
    ui.popup.classList.remove('is-pinned');
    ui.popup.hidden = true;
    popupOverlay.setPosition(undefined);
  }

  function fillPopup(feature) {
    ui.attributes.replaceChildren();
    const layer = feature.get('layer');
    const isBuilding = layer === 'osm_buildings' || /Polygon/.test(feature.getGeometry().getType());
    ui.title.textContent = display(feature.get('name')) === '—'
      ? (isBuilding ? 'Clădire fără nume' : 'Drum fără nume')
      : display(feature.get('name'));

    if (isBuilding) {
      const residents = n(feature.get('nr_locuitori'));
      ui.kicker.textContent = 'CLĂDIRE · ESTIMARE DEMOGRAFICĂ';
      ui.primary.textContent = residents == null ? '—' : numberRO.format(residents);
      ui.unit.textContent = 'locuitori estimați';
      appendAttribute('Clasă coropletă', ['Mică', 'Medie', 'Mare'][populationClass(residents)]);
      const area = n(feature.get('arie_sol'));
      if (area != null) appendAttribute('Suprafață la sol', `${decimalRO.format(area)} m²`);
      appendAttribute('Regim de înălțime', feature.get('regim_inaltime'));
    } else {
      const cap = n(feature.get('capacitate_trafic'));
      ui.kicker.textContent = 'DRUM · CAPACITATE ESTIMATĂ';
      ui.primary.textContent = cap == null ? '—' : numberRO.format(cap);
      ui.unit.textContent = 'mașini / oră (estimare după clasa OSM)';
      appendAttribute('Categoria highway', feature.get('highway'));
      appendAttribute('Sursa calculului', feature.get('sursa_capacitate'));
    }
    appendAttribute('ID OpenStreetMap', feature.get('osm_id'));
    ui.hint.textContent = popupLocked ? 'Apasă × sau Escape pentru a închide' : 'Clic pentru a fixa informațiile';
  }

  function showPopup(feature, coordinate) {
    currentFeature = feature;
    fillPopup(feature);
    ui.popup.hidden = false;
    ui.popup.classList.toggle('is-pinned', popupLocked);
    popupOverlay.setPosition(coordinate); // Coordonatele exacte ale mouse-ului / clicului.
  }

  function findFeature(pixel) {
    return map.forEachFeatureAtPixel(pixel, (feature, layer) => {
      return layer === roadLayer || layer === buildingLayer ? feature : undefined;
    }, {hitTolerance: 5, layerFilter: (layer) => layer === buildingLayer || layer === roadLayer});
  }

  map.on('pointermove', (event) => {
    if (event.dragging) return;
    const lonLat = ol.proj.toLonLat(event.coordinate);
    ui.coordinates.textContent = `Lon: ${lonLat[0].toFixed(5)}  |  Lat: ${lonLat[1].toFixed(5)}`;
    if (popupLocked) return;
    const feature = findFeature(event.pixel);
    map.getTargetElement().style.cursor = feature ? 'pointer' : '';
    if (feature) showPopup(feature, event.coordinate);
    else closePopup();
  });

  map.on('singleclick', (event) => {
    const feature = findFeature(event.pixel);
    if (!feature) return closePopup();
    popupLocked = true;
    showPopup(feature, event.coordinate);
  });
  map.getViewport().addEventListener('mouseleave', () => {
    if (!popupLocked) closePopup();
  });
  ui.close.addEventListener('click', closePopup);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePopup();
  });

  function updateQuantiles(features) {
    const values = features.map((f) => n(f.get('nr_locuitori')))
      .filter((x) => x != null).sort((a, b) => a - b);
    if (!values.length) {
      populationLimits = [0, 0];
      ui.low.textContent = ui.mid.textContent = ui.high.textContent = '—';
      return;
    }
    const a = values[Math.floor((values.length - 1) / 3)];
    const b = values[Math.floor(2 * (values.length - 1) / 3)];
    populationLimits = [a, b];
    ui.low.textContent = `≤ ${numberRO.format(a)}`;
    ui.mid.textContent = `${numberRO.format(a + 1)}–${numberRO.format(b)}`;
    ui.high.textContent = `> ${numberRO.format(b)}`;
  }

  function fitVisible() {
    const extent = ol.extent.createEmpty();
    let visible = 0;
    if (buildingLayer.getVisible() && buildingSource.getFeatures().length) {
      ol.extent.extend(extent, buildingSource.getExtent());
      visible++;
    }
    if (roadLayer.getVisible() && roadSource.getFeatures().length) {
      ol.extent.extend(extent, roadSource.getExtent());
      visible++;
    }
    if (!visible || ol.extent.isEmpty(extent) || !extent.every(Number.isFinite)) {
      status('Nu există straturi geografice vizibile pentru încadrare.', 'error');
      return;
    }
    map.updateSize();
    view.fit(extent, {padding: [62, 62, 62, 62], maxZoom: 17, duration: 700});
  }

  function loadCollection(collection, label) {
    if (!collection || collection.type !== 'FeatureCollection') {
      throw new Error('Fișierul trebuie să conțină un GeoJSON FeatureCollection.');
    }
    const features = format.readFeatures(collection, {
      dataProjection: 'EPSG:4326',
      featureProjection: view.getProjection()
    });
    const buildings = [];
    const roads = [];
    for (const f of features) {
      const geometry = f.getGeometry();
      if (!geometry) continue;
      const type = geometry.getType();
      const layer = f.get('layer');
      if (layer === 'osm_buildings' || (!layer && /Polygon/.test(type))) {
        buildings.push(f);
      } else if (layer === 'osm_roads' || (!layer && /LineString/.test(type))) {
        const highway = f.get('highway');
        if (highway != null && String(highway).trim()) {
          // Sursa de adevăr este atributul highway: se recalculează exact.
          const highwayClass = String(highway).trim().toLowerCase();
          f.set('capacitate_trafic', trafficRules.get(highwayClass) ?? 50, true);
        }
        roads.push(f);
      }
    }
    if (!buildings.length && !roads.length) {
      throw new Error('Nu există geometrii de clădiri sau drumuri în GeoJSON.');
    }
    for (const f of [...buildings, ...roads]) {
      const ex = f.getGeometry().getExtent();
      if (!ex.every(Number.isFinite)) throw new Error('Datele conțin coordonate geografice invalide.');
    }

    closePopup();
    updateQuantiles(buildings);
    buildingSource.clear(true);
    roadSource.clear(true);
    buildingSource.addFeatures(buildings);
    roadSource.addFeatures(roads);
    buildingLayer.setVisible(true);
    roadLayer.setVisible(true);
    ui.buildings.checked = true;
    ui.roads.checked = true;
    ui.buildings.disabled = buildings.length === 0;
    ui.roads.disabled = roads.length === 0;
    ui.countBuildings.textContent = numberRO.format(buildings.length);
    ui.countRoads.textContent = numberRO.format(roads.length);
    const total = buildings.reduce((sum, feature) => sum + (n(feature.get('nr_locuitori')) ?? 0), 0);
    ui.populationTotal.textContent = numberRO.format(total);
    currentFile = label;
    status(`Încărcate: ${numberRO.format(buildings.length)} clădiri și ${numberRO.format(roads.length)} drumuri din ${label}.`, 'success');
    fitVisible();
    console.info('WEBGIS GIS-6 date:', {buildings: buildings.length, roads: roads.length, residents: total});
  }

  async function loadDefault() {
    status(`Se încarcă automat datele din ${defaultFile}...`);
    const response = await fetch(defaultUrl.href, {cache: 'no-store'});
    if (!response.ok) throw new Error(`HTTP ${response.status}: fișierul ${defaultFile} nu a putut fi încărcat.`);
    let json;
    try {
      json = await response.json();
    } catch (error) {
      throw new Error(`Răspunsul de la ${defaultUrl.href} nu este un GeoJSON JSON valid. Verifică dacă serverul servește fișierul, nu pagina HTML.`);
    }
    loadCollection(json, defaultFile);
  }

  async function loadSelectedFile() {
    const file = ui.file.files && ui.file.files[0];
    if (!file) {
      ui.load.disabled = true;
      try { await loadDefault(); }
      catch (error) {
        status(`Eroare GeoJSON: ${error.message}`, 'error');
        console.error('WEBGIS GIS-6 reîncărcare:', error);
      } finally { ui.load.disabled = false; }
      return;
    }
    ui.load.disabled = true;
    try {
      status(`Se citește fișierul ${file.name}...`);
      const json = JSON.parse(await file.text());
      loadCollection(json, file.name);
    } catch (error) {
      status(`Eroare GeoJSON: ${error.message}`, 'error');
      console.error('WEBGIS GIS-6 import:', error);
    } finally {
      ui.load.disabled = false;
    }
  }

  ui.load.addEventListener('click', loadSelectedFile);
  ui.fit.addEventListener('click', fitVisible);
  ui.file.addEventListener('change', () => {
    const selected = ui.file.files && ui.file.files[0];
    if (selected) status(`Selectat: ${selected.name}. Apasă „Încarcă & încadrează”.`);
  });
  ui.osm.addEventListener('change', () => osmLayer.setVisible(ui.osm.checked));
  ui.buildings.addEventListener('change', () => {
    buildingLayer.setVisible(ui.buildings.checked); closePopup();
  });
  ui.roads.addEventListener('change', () => {
    roadLayer.setVisible(ui.roads.checked); closePopup();
  });
  ui.reset.addEventListener('click', () => {
    closePopup();
    view.animate({center: ol.proj.fromLonLat([26.088, 44.4415]), zoom: 14, duration: 650});
  });

  console.info('WEBGIS GIS-6: inițializare OpenLayers reușită.');
  loadDefault().catch((error) => {
    status(`Datele nu au putut fi încărcate automat: ${error.message}. Poți selecta manual GeoJSON-ul.`, 'error');
    console.error('WEBGIS GIS-6 încărcare automată:', error);
  });
  } catch (error) {
    status(`Eroare la inițializarea hărții: ${error.message}`, 'error');
    console.error('WEBGIS GIS-6 inițializare:', error);
  }
})();
