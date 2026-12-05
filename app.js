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
  updateGenderVisibility();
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
    updateGenderVisibility();
  } else {
    onboardingScreen.classList.remove("hidden");
    playStep("step-welcome");
  }
}

const placesList = document.getElementById("placesList");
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
    container.innerHTML = `<p style="text-align:center; color:#8a99ae; padding: 20px;">По вашему запросу ничего не нашлось</p>`;
    return;
  }

  filteredByGender.forEach((place) => {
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

window.openPlaceDetails = function (id) {
  const place = placesData.find((p) => p.id === id);
  if (!place) return;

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

  placeModal.classList.add("active");
};

window.closeModal = function (e) {
  if (
    !e ||
    e.target === placeModal ||
    e.target.classList.contains("modal-close")
  ) {
    placeModal.classList.remove("active");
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