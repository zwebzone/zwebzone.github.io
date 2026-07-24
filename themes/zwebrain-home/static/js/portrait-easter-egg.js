(function () {
  const portrait = document.querySelector(".page-portrait img");
  if (!portrait) {
    return;
  }

  let wiggleCount = 0;
  let isDraining = false;

  const countWiggle = () => {
    if (isDraining) {
      return;
    }

    wiggleCount += 1;
    if (wiggleCount > 10) {
      isDraining = true;
      portrait.classList.add("is-draining");
    }
  };

  portrait.addEventListener("mouseenter", countWiggle);
  portrait.addEventListener("focus", countWiggle);
})();
