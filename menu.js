/**
 * Hoofdmenu op gsm: sluit het menu bij een tik ernaast, op een link of met Escape.
 * Openen en sluiten via de knop zelf doet <details> zonder JavaScript.
 */
(function () {
  const closeMenu = (event) => {
    const menu = document.querySelector(".mobile-menu[open]");
    if (!menu) return;
    if (event.type === "keydown") {
      if (event.key !== "Escape") return;
      menu.querySelector("summary").focus();
    } else if (menu.contains(event.target) && !event.target.closest("a")) {
      return;
    }
    menu.open = false;
  };
  document.addEventListener("click", closeMenu);
  document.addEventListener("keydown", closeMenu);
})();
