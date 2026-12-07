const CAT_META = {
  Мечети: { color: "#0d3b2e" },
  "Халяль еда": { color: "#d9822b" },
  Супермаркеты: { color: "#2f6fd0" },
  Аптеки: { color: "#2e9e6b" },
  Больницы: { color: "#d64545" },
  МФЦ: { color: "#1a8f96" },
  Посольства: { color: "#6b5bd2" },
  "Beauty салоны": { color: "#c9468a" },
};

function hasCoords(p) {
  return typeof p.lat === "number" && typeof p.lng === "number";
}

let userData = {
  visit: null,
  gender: null,
  name: null,
  startDate: null,
  checklist: {},
};
const CHECKLIST_DAYS = 22;

const onboardingScreen = document.getElementById("onboardingScreen");
const appContent = document.getElementById("appContent");

function persistUser() {
  localStorage.setItem("muslim_app_user", JSON.stringify(userData));
}

function startChecklistClock() {
  if (!userData.startDate) userData.startDate = Date.now();
}

function getChecklistDay() {
  if (!userData.startDate) return null;
  return Math.floor((Date.now() - userData.startDate) / 86400000) + 1;
}

function playStep(id) {
  document
    .querySelectorAll(".onboarding-step")
    .forEach((s) => s.classList.remove("active", "shown", "leaving"));
  const step = document.getElementById(id);
  step.classList.add("active");
  setTimeout(() => step.classList.add("shown"), 850);
}

window.nextOnboardingStep = function (currentId, nextId) {
  const cur = document.getElementById(currentId);
  cur.classList.add("leaving");
  setTimeout(() => playStep(nextId), 260);
};

window.selectOption = function (btn, type) {
  const parent = btn.parentElement;
  if (parent.classList.contains("locked")) return;
  parent.classList.add("locked");
  btn.classList.add("selected");

  userData[type] = btn.dataset.value;

  setTimeout(() => {
    if (type === "visit") {
      nextOnboardingStep("step-visit", "step-gender");
    } else if (userData.visit === "first") {
      startChecklistClock();
      persistUser();
      updateProfileUI();
      updateGenderVisibility();
      nextOnboardingStep("step-gender", "step-tip");
    } else {
      finishOnboarding();
    }
  }, 450);
};

window.finishOnboarding = function () {
  if (userData.visit === "first") startChecklistClock();
  persistUser();
  onboardingScreen.classList.add("hidden");
  updateProfileUI();
  updateGenderVisibility();
  updateChecklistFab();
};

window.showChecklistSpot = function () {
  finishOnboarding();
  setTimeout(spotlightFab, 700);
};

function checkUserData() {
  const savedData = localStorage.getItem("muslim_app_user");
  if (savedData) {
    userData = Object.assign(userData, JSON.parse(savedData));
    userData.checklist = userData.checklist || {};

    if (userData.visit === "first" && !userData.startDate) {
      startChecklistClock();
      persistUser();
    }
    onboardingScreen.classList.add("hidden");
    updateProfileUI();
    updateGenderVisibility();
    updateChecklistFab();
  } else {
    onboardingScreen.classList.remove("hidden");
    playStep("step-welcome");
  }
}

let favorites = JSON.parse(localStorage.getItem("muslim_favorites")) || [];

function saveFavorites() {
  localStorage.setItem("muslim_favorites", JSON.stringify(favorites));
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((favId) => favId !== id);
  } else {
    favorites.push(id);
  }
  saveFavorites();
  updateView();
  updateModalFavBtn();
  updateProfileUI();
  if (typeof updateMapMarkers === "function") updateMapMarkers();
  if (typeof updateHomeMapMarkers === "function") updateHomeMapMarkers();
}

window.toggleFavoriteFromModal = function () {
  if (currentModalPlaceId) toggleFavorite(currentModalPlaceId);
};

function updateChecklistFab() {
  const fab = document.getElementById("checklistFab");
  if (!fab) return;
  const day = getChecklistDay();
  const visible =
    userData.visit === "first" &&
    day !== null &&
    day <= CHECKLIST_DAYS &&
    onboardingScreen.classList.contains("hidden");

  if (visible) {
    document.getElementById("fabDay").textContent =
      `День ${day} из ${CHECKLIST_DAYS}`;
  }
  fab.classList.toggle("hidden", !visible);
}

let spotlightTimer = null;
function spotlightFab() {
  const fab = document.getElementById("checklistFab");
  if (!fab || fab.classList.contains("hidden")) return;
  fab.classList.add("spotlight");
  clearTimeout(spotlightTimer);
  spotlightTimer = setTimeout(stopSpotlight, 8000);
}

function stopSpotlight() {
  clearTimeout(spotlightTimer);
  const fab = document.getElementById("checklistFab");
  if (fab) fab.classList.remove("spotlight");
}

const CHECKLIST_ITEMS = [
  { key: "mosque", cat: "Мечети", label: "Ближайшая мечеть", query: "мечеть" },
  {
    key: "food",
    cat: "Халяль еда",
    label: "Ближайшая халяльная еда",
    query: "халяль",
  },
  {
    key: "shop",
    cat: "Супермаркеты",
    label: "Ближайший супермаркет",
    query: "супермаркет",
  },
  {
    key: "pharmacy",
    cat: "Аптеки",
    label: "Ближайшая аптека",
    query: "аптека",
  },
  {
    key: "hospital",
    cat: "Больницы",
    label: "Ближайшая больница",
    query: "больница",
  },
  {
    key: "mfc",
    cat: "МФЦ",
    label: "Ближайший МФЦ",
    query: "МФЦ Мои документы",
  },
  {
    key: "embassy",
    cat: "Посольства",
    label: "Ближайшее посольство",
    query: "посольство",
  },
];

const USEFUL_APPS = [
  {
    letter: "Я",
    name: "Яндекс Карты",
    url: "https://yandex.ru/maps",
    desc: "Карты и навигация",
  },
  {
    letter: "2",
    name: "2ГИС",
    url: "https://2gis.ru/moscow",
    desc: "Карта города, места и маршруты",
  },
  {
    letter: "Я",
    name: "Яндекс Go",
    url: "https://go.yandex/",
    desc: "Такси и поездки",
  },
  {
    letter: "М",
    name: "Метро Москвы",
    url: "https://www.mosmetro.ru",
    desc: "Схема метро и маршруты",
  },
  {
    letter: "D",
    name: "Delivery Club",
    url: "https://www.delivery-club.ru",
    desc: "Доставка еды и продуктов",
  },
  {
    letter: "Я",
    name: "Яндекс Еда",
    url: "https://eda.yandex.ru",
    desc: "Доставка из ресторанов",
  },
  {
    letter: "Я",
    name: "Яндекс Лавка",
    url: "https://lavka.yandex.ru",
    desc: "Продукты за несколько минут",
  },
  {
    letter: "Г",
    name: "Госуслуги",
    url: "https://www.gosuslugi.ru",
    desc: "Документы и государственные услуги",
  },
  {
    letter: "M",
    name: "Mos.ru",
    url: "https://www.mos.ru",
    desc: "Городские услуги Москвы",
  },
  {
    letter: "Я",
    name: "Яндекс Переводчик",
    url: "https://translate.yandex.ru",
    desc: "Перевод текста и фото",
  },
];

const PIN_SMALL_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>';
const PHONE_SVG =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"></path></svg>';

function nearestPlace(cat) {
  if (typeof placesData === "undefined") return null;
  let best = null;
  let bestDist = Infinity;
  placesData
    .filter((p) => p.category === cat && hasCoords(p))
    .forEach((p) => {
      const d = getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        p.lat,
        p.lng,
      );
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    });
  return best ? { place: best, dist: bestDist } : null;
}

function formatDistance(km) {
  return km < 1 ? Math.round(km * 1000) + " м" : km.toFixed(1) + " км";
}

function isChecklistActive() {
  const day = getChecklistDay();
  return userData.visit === "first" && day !== null && day <= CHECKLIST_DAYS;
}

function renderChecklist() {
  const list = document.getElementById("clList");
  if (!list) return;

  if (isChecklistActive()) {
    document.getElementById("clTitle").textContent = "Чеклист на первые дни";
    document.getElementById("clSub").textContent =
      `День ${Math.min(getChecklistDay(), CHECKLIST_DAYS)} из ${CHECKLIST_DAYS}`;
  } else {
    document.getElementById("clTitle").textContent = "Полезное в Москве";
    document.getElementById("clSub").textContent =
      "Что рядом, экстренные номера и нужные приложения.";
  }

  const done = userData.checklist || {};
  let doneCount = 0;

  list.innerHTML = CHECKLIST_ITEMS.map((item) => {
    const found = nearestPlace(item.cat);
    const isDone = !!done[item.key];
    if (isDone) doneCount++;

    let name, dist, action;
    if (found) {
      name = found.place.name;
      dist = formatDistance(found.dist);
      action = `<button class="cl-go" onclick="showOnMap(${found.place.id})">${PIN_SMALL_SVG}На карте</button>`;
    } else {
      name = "Найти в Яндекс Картах";
      dist = "";
      action = `<a class="cl-go" href="https://yandex.ru/maps/?text=${encodeURIComponent(item.query)}" target="_blank" rel="noopener">${PIN_SMALL_SVG}Открыть</a>`;
    }

    return `<div class="cl-item ${isDone ? "done" : ""}">
      <button class="cl-check" onclick="toggleChecklistItem('${item.key}')">✓</button>
      <div class="cl-info">
        <div class="cl-label">${item.label}</div>
        <div class="cl-name">${name}</div>
        <div class="cl-dist">${dist}</div>
      </div>
      ${action}
    </div>`;
  }).join("");

  document.getElementById("clBar").style.width =
    (doneCount / CHECKLIST_ITEMS.length) * 100 + "%";
  document.getElementById("clProgressLabel").textContent =
    `Готово: ${doneCount} из ${CHECKLIST_ITEMS.length}`;
  document.getElementById("clHint").textContent = userLocationReal
    ? ""
    : "Не удалось определить, где вы находитесь, поэтому расстояния считаются от центра Москвы. Разрешите доступ к геолокации, и всё станет точнее.";

  document.getElementById("clPaneSos").innerHTML = `
    <a class="sos-card urgent" href="tel:112">
      <div class="sos-number">112</div>
      <div class="sos-text">
        <div class="sos-name">Единый номер экстренных служб</div>
        <div class="sos-desc">Полиция, скорая, МЧС. Операторы часто говорят по-английски.</div>
      </div>
      <div class="sos-call">${PHONE_SVG}</div>
    </a>
    <a class="sos-card info" href="tel:+74957777777">
      <div class="sos-number">+7 (495)<br>777-77-77</div>
      <div class="sos-text">
        <div class="sos-name">Справочная служба Правительства Москвы</div>
        <div class="sos-desc">Помощь по городским вопросам и документам.</div>
      </div>
      <div class="sos-call">${PHONE_SVG}</div>
    </a>`;

  document.getElementById("clPaneApps").innerHTML = USEFUL_APPS.map(
    (
      app,
    ) => `<a class="app-row" href="${app.url}" target="_blank" rel="noopener">
      <div class="app-tile">${app.letter}</div>
      <div>
        <div class="app-name">${app.name}</div>
        <div class="app-desc">${app.desc}</div>
      </div>
      <div class="app-open">↗</div>
    </a>`,
  ).join("");
}

window.setChecklistTab = function (tab) {
  document
    .querySelectorAll(".cl-tab")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  const panes = {
    nearby: "clPaneNearby",
    sos: "clPaneSos",
    apps: "clPaneApps",
  };
  Object.entries(panes).forEach(([key, id]) => {
    document.getElementById(id).style.display = key === tab ? "block" : "none";
  });
};

window.openChecklist = function (tab) {
  stopSpotlight();
  renderChecklist();
  setChecklistTab(typeof tab === "string" ? tab : "nearby");
  document.getElementById("checklistModal").classList.add("active");
};

window.closeChecklist = function () {
  document.getElementById("checklistModal").classList.remove("active");
};

window.toggleChecklistItem = function (key) {
  userData.checklist = userData.checklist || {};
  userData.checklist[key] = !userData.checklist[key];
  persistUser();
  renderChecklist();
};

window.showOnMap = function (id) {
  closeChecklist();
  switchTab("map");
  setTimeout(() => {
    const place = placesData.find((p) => p.id === id);
    if (place && typeof map !== "undefined") selectMapPlace(place);
  }, 250);
};

const placesList = document.getElementById("placesList");
const favoritesList = document.getElementById("favoritesList");
const searchInput = document.getElementById("searchInput");
const searchDropdown = document.getElementById("searchDropdown");
const placeModal = document.getElementById("placeModal");

let currentFilter = "Все";
let currentSearch = "";
let currentMapFilter = "Все";

function renderPlaces(placesArray, container, showCategoryBadge) {
  container.innerHTML = "";

  let filteredByGender = placesArray;
  if (userData.gender === "male") {
    filteredByGender = placesArray.filter(
      (p) => p.category !== "Beauty салоны",
    );
  }

  if (filteredByGender.length === 0) {
    if (container === favoritesList) {
      container.innerHTML = `<div class="empty-state"><div class="icon">♡</div><h3>Здесь пока ничего нет</h3><p>Понравилось какое-то место? Нажмите на сердечко, и оно появится здесь.</p></div>`;
    } else {
      container.innerHTML = `<p style="text-align:center; color:#8a99ae; padding: 20px;">По вашему запросу ничего не нашлось</p>`;
    }
    return;
  }

  filteredByGender.forEach((place) => {
    const isFav = favorites.includes(place.id);
    const card = document.createElement("div");
    card.className = "place-card";

    const badge =
      showCategoryBadge && place.category
        ? `<div class="place-cat-badge" style="--cat-color:${(CAT_META[place.category] || {}).color || "#0d3b2e"}">${place.category}</div>`
        : "";

    card.innerHTML = `
      <div class="place-info" onclick="openPlaceDetails(${place.id})">
        ${badge}
        <h3>${place.name}</h3>
        <p>${place.address}</p>
      </div>
      <div class="place-actions">
        ${place.hasClosedRooms ? `<div class="place-badge">Есть комнаты</div>` : ""}
        <button class="fav-btn ${isFav ? "active" : ""}" onclick="toggleFavorite(${place.id}); event.stopPropagation();">
          ${isFav ? "♥" : "♡"}
        </button>
      </div>
    `;
    container.appendChild(card);
  });
}

function getFilteredPlaces() {
  let filtered = placesData;

  if (userData.gender === "male") {
    filtered = filtered.filter((p) => p.category !== "Beauty салоны");
  }

  if (currentFilter !== "Все") {
    filtered = filtered.filter((p) => p.category === currentFilter);
  }

  if (currentSearch.trim() !== "") {
    const query = currentSearch.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.address.toLowerCase().includes(query),
    );
  }
  return filtered;
}

function updateView() {
  const filtered = getFilteredPlaces();
  const showAll = currentFilter !== "Все" || currentSearch.trim() !== "";
  const mixed = currentFilter === "Все" && currentSearch.trim() === "";
  renderPlaces(showAll ? filtered : filtered.slice(0, 10), placesList, mixed);

  const favPlaces = placesData.filter((p) => favorites.includes(p.id));
  renderPlaces(favPlaces, favoritesList, false);
}

function updateGenderVisibility() {
  const isMale = userData.gender === "male";

  document.querySelectorAll('[data-gender="female"]').forEach((el) => {
    el.style.display = isMale ? "none" : "flex";
  });

  if (isMale && currentFilter === "Beauty салоны") {
    currentFilter = "Все";
    currentMapFilter = "Все";
    syncFilterButtons("Все");
  }
  updateView();
}

function syncFilterButtons(filter) {
  document
    .querySelectorAll(
      "#homeFilters .filter-btn, #mapOverlayFilters .filter-btn",
    )
    .forEach((b) => b.classList.toggle("active", b.dataset.filter === filter));
}

document.querySelectorAll("#homeFilters .filter-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    currentFilter = e.currentTarget.dataset.filter;
    currentMapFilter = currentFilter;
    syncFilterButtons(currentFilter);
    updateView();
    updateMapMarkers();
    updateHomeMapMarkers();
  });
});

searchInput.addEventListener("input", (e) => {
  const query = e.target.value.toLowerCase().trim();

  if (query.length === 0) {
    searchDropdown.classList.remove("active");
    currentSearch = "";
    updateView();
    return;
  }

  let results = placesData.filter(
    (p) =>
      p.name.toLowerCase().includes(query) ||
      p.address.toLowerCase().includes(query),
  );

  if (userData.gender === "male") {
    results = results.filter((p) => p.category !== "Beauty салоны");
  }

  results = results.slice(0, 5);

  if (results.length > 0) {
    searchDropdown.innerHTML = results
      .map(
        (place) => `
          <div class="search-result-item" onclick="selectSearchResult(${place.id})">
            <h4>${place.name}</h4>
            <p>${place.address}</p>
          </div>
        `,
      )
      .join("");
    searchDropdown.classList.add("active");
  } else {
    searchDropdown.innerHTML = `<div class="search-result-empty">По вашему запросу ничего не нашлось</div>`;
    searchDropdown.classList.add("active");
  }
});

window.selectSearchResult = function (id) {
  searchDropdown.classList.remove("active");
  searchInput.value = "";
  openPlaceDetails(id);
};

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-container")) {
    searchDropdown.classList.remove("active");
  }
});

window.switchTab = function (tabName) {
  document
    .querySelectorAll(".tab-content")
    .forEach((tab) => tab.classList.remove("active"));
  document.getElementById("tab-" + tabName).classList.add("active");

  document
    .querySelectorAll(".nav-item")
    .forEach((item) => item.classList.remove("active"));
  const navItems = document.querySelectorAll(".nav-item");
  if (tabName === "home") navItems[0].classList.add("active");
  if (tabName === "map") navItems[1].classList.add("active");
  if (tabName === "favorites") navItems[2].classList.add("active");
  if (tabName === "profile") navItems[3].classList.add("active");

  if (tabName === "map" && typeof map !== "undefined") {
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }
  if (tabName === "home" && typeof homeMap !== "undefined") {
    setTimeout(() => {
      homeMap.invalidateSize();
    }, 100);
  }
  appContent.scrollTo({ top: 0, behavior: "smooth" });
};

let map, homeMap;
let markersLayer, homeMarkersLayer;
let activeMapPlaceId = null;

function pinGlyph(category, color, stroke) {
  const common = `fill="none" stroke="${color}" stroke-width="${stroke || 1.8}" stroke-linecap="round" stroke-linejoin="round"`;
  let inner;
  if (category === "Мечети") {
    inner = `<path d="M5 20v-6a7 7 0 0 1 14 0v6z" ${common}/><path d="M12 4v3M3 20h18" ${common}/>`;
  } else if (category === "Халяль еда") {
    inner = `<path d="M7 3v6a2.5 2.5 0 0 0 5 0V3M9.5 3v18" ${common}/><path d="M17 21V3c-2.2 1.6-3.2 4-3.2 7H17" ${common}/>`;
  } else if (category === "Супермаркеты") {
    inner = `<path d="M5 8h14l-1 12H6z" ${common}/><path d="M9 8V7a3 3 0 0 1 6 0v1" ${common}/>`;
  } else if (category === "Больницы") {
    inner = `<path d="M12 4v16M4 12h16" ${common}/>`;
  } else if (category === "Аптеки") {
    inner = `<g transform="rotate(-45 12 12)"><rect x="2.5" y="8" width="19" height="8" rx="4" ${common}/><path d="M12 8v8" ${common}/></g>`;
  } else if (category === "Посольства") {
    inner = `<path d="M6 21V4" ${common}/><path d="M6 5h12l-3 4 3 4H6" ${common}/>`;
  } else if (category === "МФЦ") {
    inner = `<path d="M6 3h8l4 4v14H6z" ${common}/><path d="M14 3v4h4M9 12h6M9 16h6" ${common}/>`;
  } else {
    inner = `<path d="M12 3l2 5.5L19.5 10 14 12l-2 5.5L10 12l-5.5-2L10 8.5z" ${common}/>`;
  }
  return `<svg viewBox="0 0 24 24" width="100%" height="100%">${inner}</svg>`;
}

function createMarkerIcon(place) {
  const color = (CAT_META[place.category] || {}).color || "#0d3b2e";
  const html = `<div class="pin-marker">
    <svg width="36" height="44" viewBox="0 0 36 44">
      <path d="M18 42C18 42 33 28 33 17.5 33 8.9 26.3 2.5 18 2.5S3 8.9 3 17.5C3 28 18 42 18 42z" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>
      <g transform="translate(10.2 9.7) scale(0.65)">${pinGlyph(place.category, "#ffffff", 2.2).replace('width="100%" height="100%"', 'width="24" height="24"')}</g>
    </svg>
  </div>`;
  return L.divIcon({
    html,
    className: "",
    iconSize: [36, 44],
    iconAnchor: [18, 42],
  });
}

function selectMapPlace(place) {
  activeMapPlaceId = place.id;
  document.getElementById("mapCardTitle").textContent = place.name;
  document.getElementById("mapCardAddress").textContent = place.address;
  document.getElementById("mapBottomCard").style.display = "block";
  map.flyTo([place.lat, place.lng], 14, { duration: 0.5 });
}

function initMaps() {
  if (typeof map !== "undefined" && map) return;
  map = L.map("map", { zoomControl: false }).setView([55.7558, 37.6173], 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "",
    maxZoom: 19,
  }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);

  homeMap = L.map("homeMap", {
    zoomControl: false,
    attributionControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
  }).setView([55.7558, 37.6173], 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "",
    maxZoom: 19,
  }).addTo(homeMap);
  homeMarkersLayer = L.layerGroup().addTo(homeMap);

  updateMapMarkers();
  updateHomeMapMarkers();

  document.querySelectorAll("#mapOverlayFilters .filter-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      currentMapFilter = e.currentTarget.dataset.filter;
      currentFilter = currentMapFilter;
      syncFilterButtons(currentMapFilter);
      updateMapMarkers();
      updateHomeMapMarkers();
      updateView();
      closeMapCard();
    });
  });
}

function updateMapMarkers() {
  if (!markersLayer) return;
  markersLayer.clearLayers();

  let baseData = placesData;
  if (userData.gender === "male") {
    baseData = placesData.filter((p) => p.category !== "Beauty салоны");
  }

  const filtered =
    currentMapFilter === "Все"
      ? baseData
      : baseData.filter((p) => p.category === currentMapFilter);

  filtered.filter(hasCoords).forEach((place) => {
    const marker = L.marker([place.lat, place.lng], {
      icon: createMarkerIcon(place),
    }).addTo(markersLayer);
    marker.on("click", () => selectMapPlace(place));
  });
}

function updateHomeMapMarkers() {
  if (!homeMarkersLayer) return;
  homeMarkersLayer.clearLayers();

  let baseData = placesData;
  if (userData.gender === "male") {
    baseData = placesData.filter((p) => p.category !== "Beauty салоны");
  }

  let filtered = baseData;
  if (currentFilter !== "Все") {
    filtered = filtered.filter((p) => p.category === currentFilter);
  }

  filtered
    .filter(hasCoords)
    .slice(0, 30)
    .forEach((place) => {
      L.marker([place.lat, place.lng], { icon: createMarkerIcon(place) }).addTo(
        homeMarkersLayer,
      );
    });
}

window.closeMapCard = function () {
  document.getElementById("mapBottomCard").style.display = "none";
  activeMapPlaceId = null;
};

window.openPlaceFromMap = function () {
  if (activeMapPlaceId) openPlaceDetails(activeMapPlaceId);
};

let currentModalPlaceId = null;

window.openPlaceDetails = function (id) {
  const place = placesData.find((p) => p.id === id);
  if (!place) return;
  currentModalPlaceId = id;

  document.getElementById("modalTitle").textContent = place.name;
  document.getElementById("modalAddress").textContent = place.address;
  document.getElementById("modalCategory").textContent = place.category;

  const ratingValue = document.getElementById("modalRating");
  const ratingRow = ratingValue.parentElement;
  if (place.rating) {
    ratingValue.textContent = `★ ${place.rating}`;
    ratingRow.style.display = "flex";
  } else {
    ratingRow.style.display = "none";
  }

  document.getElementById("modalClosedRooms").textContent = place.hasClosedRooms
    ? "Есть"
    : "Нет";
  document.getElementById("modalPrayerSpace").textContent = place.hasPrayerSpace
    ? "Есть"
    : "Нет";
  document.getElementById("modalFeatures").textContent = (
    place.features || []
  ).join(", ");

  updateModalFavBtn();
  placeModal.classList.add("active");
};

function updateModalFavBtn() {
  const btn = document.getElementById("modalFavBtn");
  if (!currentModalPlaceId) return;
  const isFav = favorites.includes(currentModalPlaceId);
  if (isFav) {
    btn.classList.add("active");
    btn.textContent = "Уже в избранном";
  } else {
    btn.classList.remove("active");
    btn.textContent = "Добавить в избранное";
  }
}

window.closeModal = function (e) {
  if (
    !e ||
    e.target === placeModal ||
    e.target.classList.contains("modal-close")
  ) {
    placeModal.classList.remove("active");
    currentModalPlaceId = null;
  }
};

window.handleAvatarUpload = function (event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    const base64Image = e.target.result;
    localStorage.setItem("muslim_avatar", base64Image);
    applyAvatar(base64Image);
  };
  reader.readAsDataURL(file);
};

function applyAvatar(base64Image) {
  const avatarImg = document.getElementById("avatarImage");
  const avatarPlaceholder = document.getElementById("avatarPlaceholder");
  avatarImg.src = base64Image;
  avatarImg.style.display = "block";
  avatarPlaceholder.style.display = "none";

  const headerImg = document.getElementById("headerAvatarImg");
  const headerText = document.getElementById("headerAvatarText");
  headerImg.src = base64Image;
  headerImg.style.display = "block";
  headerText.style.display = "none";
}

window.enableNameEdit = function () {
  const container = document.getElementById("nameContainer");
  const text = document.getElementById("profileNameText");
  const input = document.getElementById("profileNameInput");

  text.style.display = "none";
  container.querySelector(".edit-name-icon").style.display = "none";
  input.style.display = "block";
  input.value = userData.name || "Гость";
  input.focus();
};

window.saveName = function () {
  const input = document.getElementById("profileNameInput");
  const text = document.getElementById("profileNameText");
  const container = document.getElementById("nameContainer");

  const newName = input.value.trim();
  if (newName) {
    userData.name = newName;
    localStorage.setItem("muslim_app_user", JSON.stringify(userData));
    text.textContent = newName;
    if (!localStorage.getItem("muslim_avatar")) {
      document.getElementById("headerAvatarText").textContent = newName
        .charAt(0)
        .toUpperCase();
    }
  }

  input.style.display = "none";
  text.style.display = "block";
  container.querySelector(".edit-name-icon").style.display = "block";
};

window.handleNameEnter = function (event) {
  if (event.key === "Enter") {
    event.target.blur();
  }
};

function updateProfileUI() {
  const nameText = document.getElementById("profileNameText");
  if (userData.name) {
    nameText.textContent = userData.name;
    if (!localStorage.getItem("muslim_avatar")) {
      document.getElementById("headerAvatarText").textContent = userData.name
        .charAt(0)
        .toUpperCase();
    }
  } else {
    nameText.textContent = "Гость";
  }

  const statusText = document.getElementById("profileStatusText");
  if (userData.visit === "first") statusText.textContent = "Путешественник";
  else statusText.textContent = "Житель Москвы";

  document.getElementById("statFavCount").textContent = favorites.length;

  const daysText = document.getElementById("statDaysCount");
  const daysLabel = document.getElementById("lblDaysCount");
  if (userData.visit === "frequent") {
    daysText.textContent = "∞";
    daysLabel.textContent = "Вы здесь дома";
  } else {
    daysText.textContent = getChecklistDay() || "1";
    daysLabel.textContent = "День в Москве";
  }

  const savedAvatar = localStorage.getItem("muslim_avatar");
  if (savedAvatar) applyAvatar(savedAvatar);
}

window.resetApp = function () {
  if (
    confirm(
      "Хотите пройти анкету заново? Ваши настройки и прогресс будут сброшены.",
    )
  ) {
    localStorage.removeItem("muslim_app_user");
    localStorage.removeItem("muslim_favorites");
    localStorage.removeItem("muslim_avatar");
    location.reload();
  }
};

let userLocation = { lat: 55.7558, lng: 37.6173 };
let userLocationReal = false;
let currentLiveData = {
  prayerName: "",
  prayerTime: "",
  temp: "",
  weatherDesc: "",
  mosqueDistance: "",
  mosqueName: "",
};

function getLocationAndUpdate() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        userLocationReal = true;
        updateLiveData();
      },
      () => {
        updateLiveData();
      },
      { timeout: 5000 },
    );
  } else {
    updateLiveData();
  }
}

async function updateLiveData() {
  renderChecklist();
  let minDistance = Infinity;
  let nearestMosque = null;
  if (typeof placesData !== "undefined") {
    const mosques = placesData.filter((p) => p.category === "Мечети");
    mosques.forEach((mosque) => {
      const dist = getDistanceFromLatLonInKm(
        userLocation.lat,
        userLocation.lng,
        mosque.lat,
        mosque.lng,
      );
      if (dist < minDistance) {
        minDistance = dist;
        nearestMosque = mosque;
      }
    });
  }
  if (nearestMosque) {
    currentLiveData.mosqueDistance = minDistance.toFixed(1) + " км";
    currentLiveData.mosqueName = nearestMosque.name;
  } else {
    currentLiveData.mosqueDistance = "—";
    currentLiveData.mosqueName = "—";
  }

  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${userLocation.lat}&longitude=${userLocation.lng}&current_weather=true&timezone=auto`;
    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) throw new Error("Error");
    const weatherData = await weatherRes.json();

    if (weatherData.current_weather) {
      const temp = Math.round(weatherData.current_weather.temperature);
      currentLiveData.temp = temp + "°";

      const code = weatherData.current_weather.weathercode;
      if (code === 0) currentLiveData.weatherDesc = "ясно";
      else if (code >= 1 && code <= 3) currentLiveData.weatherDesc = "облачно";
      else if (code >= 51 && code <= 67) currentLiveData.weatherDesc = "дождь";
      else if (code >= 71 && code <= 77) currentLiveData.weatherDesc = "снег";
      else currentLiveData.weatherDesc = "облачно";
    } else {
      throw new Error("No data");
    }
  } catch (e) {
    currentLiveData.temp = "—";
    currentLiveData.weatherDesc = "Ошибка";
  }

  try {
    const today = new Date();
    const dateStr = `${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}`;
    const prayerUrl = `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${userLocation.lat}&longitude=${userLocation.lng}&method=3`;
    const prayerRes = await fetch(prayerUrl);

    if (!prayerRes.ok) throw new Error("Error");
    const prayerData = await prayerRes.json();

    if (prayerData.data && prayerData.data.timings) {
      const timings = prayerData.data.timings;
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();

      const prayerSchedule = [
        { name: "Фаджр", time: timings.Fajr },
        { name: "Зухр", time: timings.Dhuhr },
        { name: "Аср", time: timings.Asr },
        { name: "Магриб", time: timings.Maghrib },
        { name: "Иша", time: timings.Isha },
      ];

      let nextPrayer = prayerSchedule.find((p) => {
        const [h, m] = p.time.split(":").map(Number);
        return h * 60 + m > currentTime;
      });

      if (!nextPrayer) nextPrayer = prayerSchedule[0];

      currentLiveData.prayerName = nextPrayer.name;
      currentLiveData.prayerTime = nextPrayer.time;
    } else {
      throw new Error("No data");
    }
  } catch (e) {
    currentLiveData.prayerName = "—";
    currentLiveData.prayerTime = "Ошибка";
  }

  updateLiveDataText();
}

function updateLiveDataText() {
  document.getElementById("livePrayerName").textContent =
    currentLiveData.prayerName || "Загружаем...";
  document.getElementById("livePrayerTime").textContent =
    currentLiveData.prayerTime || "...";
  document.getElementById("liveTemp").textContent =
    currentLiveData.temp || "Загружаем...";
  document.getElementById("liveWeatherDesc").textContent =
    currentLiveData.weatherDesc || "...";
  document.getElementById("liveMosqueDistance").textContent =
    currentLiveData.mosqueDistance || "Загружаем...";
  document.getElementById("liveMosqueName").textContent =
    currentLiveData.mosqueName || "...";
}

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
function deg2rad(deg) {
  return deg * (Math.PI / 180);
}

document.addEventListener("DOMContentLoaded", () => {
  checkUserData();
  updateView();
  updateGenderVisibility();
  setTimeout(initMaps, 100);
  getLocationAndUpdate();
  setInterval(updateLiveData, 60000);
});