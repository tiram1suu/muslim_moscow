const appContent = document.getElementById("appContent");
const placesList = document.getElementById("placesList");
const searchInput = document.getElementById("searchInput");
const searchDropdown = document.getElementById("searchDropdown");
const placeModal = document.getElementById("placeModal");

let currentFilter = "Все";
let currentSearch = "";

function renderPlaces(placesArray, container) {
  container.innerHTML = "";

  if (placesArray.length === 0) {
    container.innerHTML = `<p style="text-align:center; color:#8a99ae; padding: 20px;">По вашему запросу ничего не нашлось</p>`;
    return;
  }

  placesArray.forEach((place) => {
    const card = document.createElement("div");
    card.className = "place-card";

    card.innerHTML = `
      <div class="place-info" onclick="openPlaceDetails(${place.id})">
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
  renderPlaces(showAll ? filtered : filtered.slice(0, 10), placesList);
}

document.querySelectorAll("#homeFilters .filter-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    currentFilter = e.currentTarget.dataset.filter;
    document
      .querySelectorAll("#homeFilters .filter-btn")
      .forEach((b) =>
        b.classList.toggle("active", b.dataset.filter === currentFilter),
      );
    updateView();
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

  const results = placesData
    .filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.address.toLowerCase().includes(query),
    )
    .slice(0, 5);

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

  appContent.scrollTo({ top: 0, behavior: "smooth" });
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

document.addEventListener("DOMContentLoaded", () => {
  updateView();
});
