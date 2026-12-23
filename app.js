(function () {
  const cities = window.CITIES || [];
  const regions = ["全部", ...Array.from(new Set(cities.map(c => c.region)))];
  let activeRegion = "全部";
  let query = "";
  let selectedId = null;
  let activeTab = "attractions"; // 属性页默认显示热门景点

  const stats = document.getElementById("stats");
  const filters = document.getElementById("filters");
  const list = document.getElementById("cityList");
  const panel = document.getElementById("panel");
  const search = document.getElementById("search");

  stats.textContent = cities.length + " 座城市";

  // OpenFreeMap 矢量底图：免费、免 API Key。样式可换 liberty / bright / positron / dark。
  const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: [10, 22],
    zoom: 1.6,
    minZoom: 1.2,
    attributionControl: { compact: true }
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  map.addControl(new maplibregl.FullscreenControl(), "bottom-right");
  map.on("load", () => map.resize());
  window.addEventListener("resize", () => map.resize());
  if (window.ResizeObserver) new ResizeObserver(() => map.resize()).observe(document.getElementById("map"));


  function esc(s) {
    return String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function visibleCities() {
    const q = query.trim().toLowerCase();
    return cities.filter(c =>
      (activeRegion === "全部" || c.region === activeRegion) &&
      (!q || (c.name + " " + c.en + " " + c.country).toLowerCase().includes(q))
    );
  }

  function renderFilters() {
    filters.innerHTML = regions.map(r =>
      '<button type="button" data-region="' + esc(r) + '" class="' + (r === activeRegion ? "active" : "") + '">' + esc(r) + "</button>"
    ).join("");
    filters.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => { activeRegion = btn.dataset.region; render(); });
    });
  }

  function renderList() {
    const items = visibleCities();
    list.innerHTML = items.length ? items.map(c =>
      '<button type="button" class="city-card' + (c.id === selectedId ? " active" : "") + '" data-id="' + esc(c.id) + '">' +
      "<strong>" + esc(c.name) + " · " + esc(c.en) + "</strong>" +
      "<small>" + esc(c.country) + " · " + esc(c.region) + " · " + esc(c.founded) + "</small></button>"
    ).join("") : '<p style="color:var(--muted)">没有符合条件的城市。</p>';
    list.querySelectorAll(".city-card").forEach(card => {
      card.addEventListener("click", () => selectCity(card.dataset.id, true));
    });
    if (layersReady && map.getLayer("cities-circle")) {
      map.setFilter("cities-circle", ["in", ["get", "id"], ["literal", items.map(c => c.id)]]);
    }
  }

  function renderPanel(city) {
    if (!city) {
      panel.innerHTML = '<div class="eyebrow">WORLD CITY HISTORY</div><h2>点一座城市</h2>' +
        '<p class="summary">从北京到布宜诺斯艾利斯，每座主要城市都有一条自己的时间线。点击地图上的金色圆点，或左侧列表，即可查看它的历史沿革。</p>';
      return;
    }
    const attractions = (window.ATTRACTIONS || {})[city.id] || [];
    const tabBody = activeTab === "history"
      ? '<ol class="timeline">' +
        city.timeline.map(([when, what]) => "<li><time>" + esc(when) + "</time><p>" + esc(what) + "</p></li>").join("") +
        "</ol>"
      : '<ol class="attractions">' +
        attractions.map(([name, desc], i) =>
          '<li><span class="rank">' + (i + 1) + '</span><div><strong>' + esc(name) + "</strong><p>" + esc(desc) + "</p></div></li>"
        ).join("") +
        "</ol>";
    panel.innerHTML =
      '<div class="eyebrow">' + esc(city.region) + " · " + esc(city.country) + "</div>" +
      "<h2>" + esc(city.name) + '</h2><div class="en">' + esc(city.en) + "</div>" +
      '<p class="summary">' + esc(city.summary) + "</p>" +
      '<div class="meta"><div><b>起源 / 建城</b>' + esc(city.founded) + "</div>" +
      "<div><b>坐标</b>" + city.lat.toFixed(2) + "°, " + city.lng.toFixed(2) + "°</div></div>" +
      '<div class="tabs" role="tablist">' +
      '<button type="button" role="tab" data-tab="attractions" class="' + (activeTab === "attractions" ? "active" : "") + '">热门景点</button>' +
      '<button type="button" role="tab" data-tab="history" class="' + (activeTab === "history" ? "active" : "") + '">历史沿革</button>' +
      "</div>" + tabBody;
    panel.querySelectorAll(".tabs button").forEach(btn => {
      btn.addEventListener("click", () => { activeTab = btn.dataset.tab; renderPanel(city); });
    });
  }

  function selectCity(id, fly) {
    const city = cities.find(c => c.id === id);
    if (!city) return;
    selectedId = id;
    activeTab = "attractions";
    refreshSelected();
    renderPanel(city);
    renderList();
    if (fly) {
      // 把城市放到未被属性面板遮挡区域的中心，避免看起来偏位
      const offset = window.innerWidth > 900 ? [-230, 0] : [0, -140];
      map.flyTo({ center: [city.lng, city.lat], zoom: Math.max(map.getZoom(), 5), offset, duration: 900 });
    }
    history.replaceState(null, "", "#" + id);
  }

  // 城市点位用 GeoJSON 图层渲染（与底图同一投影），避免 HTML 标记错位
  let layersReady = false;
  function selectedData() {
    const c = cities.find(x => x.id === selectedId);
    return { type: "FeatureCollection", features: c ? [{
      type: "Feature", geometry: { type: "Point", coordinates: [c.lng, c.lat] },
      properties: { id: c.id, name: c.name } }] : [] };
  }
  function refreshSelected() {
    if (!layersReady) return;
    const sel = map.getSource("selected"); if (sel) sel.setData(selectedData());
  }
  function addCityLayers() {
    if (layersReady) return; layersReady = true;
    map.addSource("cities", { type: "geojson", data: { type: "FeatureCollection",
      features: cities.map(c => ({ type: "Feature",
        geometry: { type: "Point", coordinates: [c.lng, c.lat] },
        properties: { id: c.id, name: c.name } })) } });
    map.addLayer({ id: "cities-circle", type: "circle", source: "cities", paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 6, 5, 9],
      "circle-color": "#e4572e", "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5 } });
    map.addSource("selected", { type: "geojson", data: selectedData() });
    map.addLayer({ id: "selected-halo", type: "circle", source: "selected", paint: {
      "circle-radius": 18, "circle-color": "#f4c95d", "circle-opacity": 0.45,
      "circle-stroke-color": "#f4c95d", "circle-stroke-width": 2 } });
    map.addLayer({ id: "selected-label", type: "symbol", source: "selected", layout: {
      "text-field": ["get", "name"], "text-size": 16,
      "text-font": ["Noto Sans Bold", "Noto Sans Regular"],
      "text-offset": [0, -1.6], "text-anchor": "bottom", "text-allow-overlap": true },
      paint: { "text-color": "#f4c95d", "text-halo-color": "rgba(13,18,36,0.95)", "text-halo-width": 2 } });
    map.on("click", "cities-circle", e => {
      if (e.features && e.features[0]) selectCity(e.features[0].properties.id, false);
    });
    map.on("mouseenter", "cities-circle", () => map.getCanvas().style.cursor = "pointer");
    map.on("mouseleave", "cities-circle", () => map.getCanvas().style.cursor = "");
    let phase = 0;
    (function pulse() {
      phase += 0.08;
      if (map.getLayer("selected-halo")) {
        map.setPaintProperty("selected-halo", "circle-radius", 15 + Math.sin(phase) * 6);
        map.setPaintProperty("selected-halo", "circle-opacity", 0.35 + Math.abs(Math.sin(phase)) * 0.35);
        map.setPaintProperty("selected-label", "text-opacity", 0.55 + Math.abs(Math.sin(phase)) * 0.45);
      }
      requestAnimationFrame(pulse);
    })();
    renderList();
  }
  if (map.loaded()) addCityLayers(); else map.on("load", addCityLayers);

  function render() { renderFilters(); renderList(); }
  search.addEventListener("input", () => { query = search.value; renderList(); });

  render();
  const initial = location.hash.replace("#", "");
  if (cities.some(c => c.id === initial)) selectCity(initial, true);
  else renderPanel(null);
})();
