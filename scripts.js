(() => {
  const scene = document.querySelector(".orb-scene");
  const orb = document.querySelector("#orb");

  scene.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const bounds = scene.getBoundingClientRect();
    const offsetX = (event.clientX - bounds.left - bounds.width / 2) / bounds.width;
    const offsetY = (event.clientY - bounds.top - bounds.height / 2) / bounds.height;
    scene.querySelector(".orb-drift").style.setProperty("--pointer-x", `${offsetX * 18}px`);
    scene.querySelector(".orb-drift").style.setProperty("--pointer-y", `${offsetY * 18}px`);
  });

  scene.addEventListener("pointerleave", () => {
    const drift = scene.querySelector(".orb-drift");
    drift.style.setProperty("--pointer-x", "0px");
    drift.style.setProperty("--pointer-y", "0px");
  });

  orb.addEventListener("click", () => {
    const isAwake = orb.classList.toggle("is-awake");
    orb.setAttribute("aria-pressed", String(isAwake));
    orb.setAttribute("aria-label", isAwake ? "Apagar o brilho" : "Acender o brilho");
  });
})();
