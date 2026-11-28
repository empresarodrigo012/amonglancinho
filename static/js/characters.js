(() => {
  const config = window.LANCHINHO || { characters: [] };
  const state = { character: "yude", color: "#ff6b6b", hair: "curto", outfit: "explorador" };
  const preview = document.getElementById("character-preview");
  const nameLabel = document.getElementById("preview-name");
  const choices = [...document.querySelectorAll(".character-choice")];

  function characterName() {
    return (config.characters.find(c => c.id === state.character) || {}).name || "Tripulante";
  }

  function renderCharacter() {
    if (!preview) return;
    const hair = {
      curto: '<path d="M39 39 Q42 16 65 17 Q88 17 91 40 L82 35 Q66 27 48 39Z"/>',
      liso: '<path d="M39 43 Q39 15 65 15 Q91 15 91 43 L86 78 L78 45 Q65 36 51 45 L46 78Z"/>',
      ondulado: '<path d="M39 43 Q34 18 54 17 Q65 7 77 18 Q96 20 91 44 Q84 36 78 39 Q66 31 54 40 Q47 35 39 43Z"/>',
      cacheado: '<path d="M39 43 Q31 27 43 22 Q43 9 57 17 Q66 7 75 17 Q91 10 92 28 Q101 36 90 47 Q82 35 76 40 Q65 29 54 41 Q46 35 39 43Z"/>',
      crespo: '<path d="M39 43 Q29 33 38 26 Q33 13 48 16 Q52 5 63 15 Q74 4 80 17 Q96 12 92 29 Q101 39 89 47 Q81 34 76 41 Q65 31 54 41 Q46 35 39 43Z"/>',
      longo: '<path d="M39 43 Q39 15 65 15 Q91 15 91 43 L92 111 L80 116 L79 44 Q65 35 51 44 L49 116 L38 111Z"/>'
    }[state.hair] || "";
    const outfit = {
      explorador: '<path d="M42 89 L88 89 L98 132 L32 132Z" fill="#273b5a"/><path d="M65 91 L65 130" stroke="#8ca8c9" stroke-width="3"/>',
      casual: '<path d="M42 89 L88 89 L98 132 L32 132Z" fill="#d8e5f5"/><path d="M56 91 L65 105 L74 91" fill="none" stroke="#60718d" stroke-width="3"/>',
      esportivo: '<path d="M42 89 L88 89 L98 132 L32 132Z" fill="#f2f5fa"/><path d="M42 100 L91 100" stroke="#ef596b" stroke-width="7"/>',
      futurista: '<path d="M42 89 L88 89 L98 132 L32 132Z" fill="#253e56"/><path d="M43 108 L87 108" stroke="#42e8df" stroke-width="4"/><circle cx="65" cy="119" r="4" fill="#42e8df"/>',
      social: '<path d="M42 89 L88 89 L98 132 L32 132Z" fill="#243149"/><path d="M57 90 L65 107 L73 90 L70 126 L60 126Z" fill="#e9edf4"/>'
    }[state.outfit] || "";
    preview.innerHTML = `<svg viewBox="0 0 130 150" role="img" aria-label="Prévia de ${characterName()}"><ellipse cx="65" cy="141" rx="37" ry="6" fill="#020617" opacity=".35"/>${outfit}<rect x="28" y="40" width="74" height="78" rx="28" fill="${state.color}" stroke="#eaf5ff" stroke-width="3"/>${hair}<rect x="42" y="51" width="46" height="26" rx="13" fill="#bdeeff" stroke="#f2fbff" stroke-width="4"/><path d="M48 57 Q63 48 82 56" stroke="white" stroke-width="4" opacity=".8" fill="none"/><rect x="20" y="64" width="12" height="39" rx="6" fill="${state.color}"/><rect x="98" y="64" width="12" height="39" rx="6" fill="${state.color}"/><path d="M39 116 L37 137 L54 137 L57 118 M73 118 L76 137 L93 137 L91 116" fill="${state.color}" stroke="#eaf5ff" stroke-width="2"/></svg>`;
    nameLabel.textContent = characterName();
  }

  choices.forEach(button => button.addEventListener("click", () => {
    choices.forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    state.character = button.dataset.character;
    renderCharacter();
  }));
  document.querySelectorAll(".color-choice").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll(".color-choice").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    state.color = button.dataset.color;
    renderCharacter();
  }));
  document.getElementById("hair-select")?.addEventListener("change", event => { state.hair = event.target.value; renderCharacter(); });
  document.getElementById("outfit-select")?.addEventListener("change", event => { state.outfit = event.target.value; renderCharacter(); });

  // Envia as escolhas selecionadas junto com o formulário de criação/entrada.
  document.querySelectorAll('form[action="/create"], form[action="/join"]').forEach(form => {
    ["character", "color", "hair", "outfit"].forEach(key => {
      const input = document.createElement("input");
      input.type = "hidden"; input.name = key; input.value = state[key]; form.appendChild(input);
    });
    form.addEventListener("submit", () => {
      form.querySelector('[name="character"]').value = state.character;
      form.querySelector('[name="color"]').value = state.color;
      form.querySelector('[name="hair"]').value = state.hair;
      form.querySelector('[name="outfit"]').value = state.outfit;
    });
  });
  renderCharacter();
})();
