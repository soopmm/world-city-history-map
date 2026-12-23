(function () {
  const cities = window.CITIES || [];
  const regions = ["全部", ...Array.from(new Set(cities.map(c => c.region)))];
  let activeRegion = "全部";
  let query = "";
  let selectedId = null;

  const stats = document.getElementById("stats");
  const filters = document.getElementById("filters");
  const list = document.getElementById("cityList");
  const panel = document.getElementById("panel");
  const search = document.getElementById("search");

  stats.textContent = cities.length + " 座城市";

  const map = L.map("map", { worldCopyJump: true, minZoom: 2 }).setView([22, 10], 2);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    subdomains: "abcd",
    maxZoom: 18
  }).addTo(map);

  const pin = L.divIcon({ className: "", html: '<div class="city-pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
  const markers = new Map();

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
    const visibleIds = new Set(items.map(c => c.id));
    markers.forEach((marker, id) => {
      if (visibleIds.has(id)) marker.addTo(map); else marker.remove();
    });
  }

  function renderPanel(city) {
    if (!city) {
      panel.innerHTML = '<div class="eyebrow">WORLD CITY HISTORY</div><h2>点一座城市</h2>' +
        '<p class="summary">从北京到布宜诺斯艾利斯，每座主要城市都有一条自己的时间线。点击地图上的金色圆点，或左侧列表，即可查看它的历史沿革。</p>';
      return;
    }
    panel.innerHTML =
      '<div class="eyebrow">' + esc(city.region) + " · " + esc(city.country) + "</div>" +
      "<h2>" + esc(city.name) + '</h2><div class="en">' + esc(city.en) + "</div>" +
      '<p class="summary">' + esc(city.summary) + "</p>" +
      '<div class="meta"><div><b>起源 / 建城</b>' + esc(city.founded) + "</div>" +
      "<div><b>坐标</b>" + city.lat.toFixed(2) + "°, " + city.lng.toFixed(2) + "°</div></div>" +
      "<h3>历史沿革</h3><ol class=\"timeline\">" +
      city.timeline.map(([when, what]) => "<li><time>" + esc(when) + "</time><p>" + esc(what) + "</p></li>").join("") +
      "</ol>";
  }

  function selectCity(id, fly) {
    const city = cities.find(c => c.id === id);
    if (!city) return;
    selectedId = id;
    renderPanel(city);
    renderList();
    if (fly) map.flyTo([city.lat, city.lng], Math.max(map.getZoom(), 4), { duration: 0.9 });
    history.replaceState(null, "", "#" + id);
  }

  cities.forEach(city => {
    const marker = L.marker([city.lat, city.lng], { icon: pin, title: city.name })
      .bindTooltip(city.name + " · " + city.en, { direction: "top", offset: [0, -10] })
      .on("click", () => selectCity(city.id, false));
    markers.set(city.id, marker);
  });

  function render() { renderFilters(); renderList(); }
  search.addEventListener("input", () => { query = search.value; renderList(); });

  render();
  const initial = location.hash.replace("#", "");
  if (cities.some(c => c.id === initial)) selectCity(initial, true);
  else renderPanel(null);
})();
