/* Estúdio: seleção de protagonista + guarda-roupa com pré-visualização ao vivo.
   Usado no menu e no lobby (o HTML vem do parcial templates/_studio.html). */
const Studio = (() => {
  const TABS = [['protagonista', 'Protagonista'], ['pele', 'Pele'], ['cabelo', 'Cabelo'], ['roupa', 'Roupa'], ['acessorio', 'Acessório']];
  let draft, tab = 'protagonista', onSave = null, root;

  const chips = (list, key, cur) => `<div class="chips">${list.map(i =>
    `<button type="button" class="chip" data-k="${key}" data-v="${i.id}" aria-pressed="${i.id === cur}">${i.nome}</button>`).join('')}</div>`;
  const swatches = (list, key, cur, label) => `<p class="sub">${label}</p><div class="swatches">${list.map(c =>
    `<button type="button" class="swatch" data-k="${key}" data-v="${c}" style="--c:${c}" aria-label="Cor ${c}" aria-pressed="${c === cur}"></button>`).join('')}</div>`;

  function body() {
    const C = L.catalog, a = draft.app;
    if (tab === 'protagonista') return `<div class="cast">${C.characters.map(c =>
      `<button type="button" class="cast-card" data-k="char" data-v="${c.id}" aria-pressed="${c.id === draft.char}">
         <span class="cast-art">${Avatar.render(c.app)}</span><strong>${c.nome}</strong><small>${c.titulo}</small></button>`).join('')}</div>
       <button type="button" class="btn ghost small" data-act="reset">Restaurar visual do protagonista</button>`;
    if (tab === 'pele') return swatches(C.skins, 'skin', a.skin, 'Tom de pele');
    if (tab === 'cabelo') return `<p class="sub">Penteado</p>${chips(C.hairs, 'hair', a.hair)}${swatches(C.hairColors, 'hairColor', a.hairColor, 'Cor do cabelo')}`;
    if (tab === 'roupa') {
      const fixed = C.outfits.find(o => o.id === a.outfit).fixed;
      return `<p class="sub">Peça</p>${chips(C.outfits, 'outfit', a.outfit)}` + (fixed
        ? '<p class="hint">Os uniformes de futebol têm cores fixas e não usam escudos nem marcas.</p>'
        : swatches(C.palette, 'c1', a.c1, 'Cor principal') + swatches(C.palette, 'c2', a.c2, 'Cor de detalhe'));
    }
    return `<p class="sub">Item</p>${chips(C.accessories, 'acc', a.acc)}` +
      (a.acc !== 'nenhum' ? swatches(C.palette, 'accColor', a.accColor, 'Cor do item') : '');
  }

  function render() {
    L.el('studio-preview').innerHTML = Avatar.render(draft.app);
    const c = L.catalog.characters[draft.char];
    L.el('studio-name').textContent = c.nome;
    L.el('studio-role').textContent = c.titulo;
    L.el('studio-tabs').innerHTML = TABS.map(([id, nome]) =>
      `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === tab}">${nome}</button>`).join('');
    L.el('studio-body').innerHTML = body();
  }

  function open(startTab, saveCb) {
    root = L.el('studio'); draft = structuredClone(L.getProfile());
    tab = startTab || 'protagonista'; onSave = saveCb;
    root.hidden = false; document.body.classList.add('modal-open');
    render(); root.querySelector('[data-tab][aria-selected="true"]').focus();
  }
  function close() { root.hidden = true; document.body.classList.remove('modal-open'); }

  function init() {
    root = L.el('studio');
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-tab],[data-k],[data-act]');
      if (!t) return;
      if (t.dataset.tab) tab = t.dataset.tab;
      else if (t.dataset.k === 'char') { draft.char = +t.dataset.v; draft.app = { ...L.catalog.characters[draft.char].app }; }
      else if (t.dataset.k) draft.app[t.dataset.k] = t.dataset.v;
      else if (t.dataset.act === 'reset') draft.app = { ...L.catalog.characters[draft.char].app };
      else if (t.dataset.act === 'save') { const p = { ...L.getProfile(), char: draft.char, app: draft.app }; L.saveProfile(p); close(); onSave && onSave(p); return; }
      else if (t.dataset.act === 'close') { close(); return; }
      render();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !root.hidden) close(); });
  }
  return { init, open };
})();
