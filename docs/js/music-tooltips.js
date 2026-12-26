(function () {
  document.querySelectorAll(".music-layout").forEach((layout) => {
    const map = layout.querySelector(".music-map");
    const albums = layout.querySelector(".music-album-grid");
    if (!map || !albums) {
      return;
    }

    function syncAlbumSize() {
      layout.style.setProperty("--music-square-size", `${map.getBoundingClientRect().width}px`);
    }

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(syncAlbumSize);
      observer.observe(map);
    }
    syncAlbumSize();
  });

  const cities = document.querySelectorAll(".music-city[data-events]");
  const zutomayoKeywords = [
    "\u771f\u591c\u4e2d",
    "\u77ac\u65f6\u6e05\u9192\u68a6",
    "\u77ac\u65f6\u6df1\u591c\u6240\u6709\u5236",
    "\u591c\u665a\u65e0\u6cd5\u56de\u907f",
    "\u6211\u6709\u591c\u591c\u591c\u75c7",
    "\u4f5c\u591c\u4e2d\u901a\u4fe1",
    "ZUTOMAYO",
    "ZTMY"
  ];

  function isZutomayoEvent(event) {
    return zutomayoKeywords.some((keyword) =>
      event.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  function appendStyledTitle(line, title) {
    if (title.includes("\u6587\u798d\u4f1d\u96f7")) {
      const span = document.createElement("span");
      span.className = "is-bunkadenrai";
      span.textContent = title;
      line.appendChild(span);
      return;
    }

    if (isZutomayoEvent(title)) {
      const span = document.createElement("span");
      span.className = "is-zutomayo";
      span.textContent = title;
      line.appendChild(span);
      return;
    }

    const parts = title.split(/(MyGO!!!!!|Ave Mujica|RAISE A SUILEN)/g);

    parts.forEach((part) => {
      if (!part) {
        return;
      }

      const span = document.createElement("span");
      if (part === "MyGO!!!!!") {
        span.className = "is-mygo";
      } else if (part === "Ave Mujica") {
        span.className = "is-ave-mujica";
      } else if (part === "RAISE A SUILEN") {
        span.className = "is-ras";
      }
      span.textContent = part;
      line.appendChild(span);
    });
  }

  function appendStyledEvent(line, event) {
    const titleMatch = event.match(/^(\d{2}\.\d{2}\s*·\s*)(.+)$/);
    if (!titleMatch) {
      appendStyledTitle(line, event);
      return;
    }

    line.appendChild(document.createTextNode(titleMatch[1]));
    appendStyledTitle(line, titleMatch[2]);
  }

  cities.forEach((city) => {
    if (city.querySelector(".music-tooltip")) {
      return;
    }

    const tooltip = document.createElement("span");
    tooltip.className = "music-tooltip";
    tooltip.setAttribute("role", "tooltip");

    const events = city.getAttribute("data-events").split("\n").filter(Boolean);
    events.forEach((event) => {
      const isTicketed = event.includes("[ticketed]");
      const cleanEvent = event.replace("[ticketed]", "").trim();
      const line = document.createElement("span");
      line.className = "music-tooltip-line";
      if (isTicketed) {
        line.classList.add("is-ticketed");
      }
      appendStyledEvent(line, cleanEvent);
      if (isTicketed) {
        const ticket = document.createElement("span");
        ticket.className = "music-ticket";
        ticket.setAttribute("role", "img");
        ticket.setAttribute("aria-label", "Upcoming");
        ticket.setAttribute("title", "Upcoming");
        line.appendChild(ticket);
      }
      tooltip.appendChild(line);
    });

    city.appendChild(tooltip);

    const map = city.closest(".music-map");
    function fitTooltip() {
      if (!map) {
        return;
      }

      const bounds = map.getBoundingClientRect();
      const minLeft = bounds.left + 8;
      const maxRight = bounds.right - 8;
      tooltip.style.setProperty("--tip-max-width", `${maxRight - minLeft}px`);

      const previousNudge = parseFloat(tooltip.style.getPropertyValue("--tip-nudge-x")) || 0;
      const rect = tooltip.getBoundingClientRect();
      const baseLeft = rect.left - previousNudge;
      const left = Math.max(minLeft, Math.min(baseLeft, maxRight - rect.width));
      tooltip.style.setProperty("--tip-nudge-x", `${left - baseLeft}px`);
    }

    city.addEventListener("mouseenter", fitTooltip);
    city.addEventListener("focus", fitTooltip);
    if (typeof ResizeObserver !== "undefined" && map) {
      const observer = new ResizeObserver(fitTooltip);
      observer.observe(map);
    }
    fitTooltip();
  });
})();
