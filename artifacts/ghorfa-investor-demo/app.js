const filterButtons = document.querySelectorAll(".filter-button");
const listingCards = document.querySelectorAll(".listing-card");
const resultsCount = document.querySelector(".results-count");

function filterListings(city) {
  let visibleCount = 0;

  listingCards.forEach((card) => {
    const visible = city === "all" || card.dataset.city === city;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  });

  resultsCount.textContent = `${visibleCount} أمثلة`;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const city = button.dataset.city;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    filterListings(city);
  });
});

filterListings("all");

const menuButton = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "فتح القائمة" : "إغلاق القائمة");
  mainNav.classList.toggle("is-open", !isOpen);
});

mainNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "فتح القائمة");
    mainNav.classList.remove("is-open");
  });
});
