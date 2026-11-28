/* Menu principal: telas, apelido, criar/entrar em sala e partida rápida. */
(async () => {
  await L.loadCatalog();
  L.applySettings(); Studio.init();
  const $ = L.el, profile = L.getProfile();
  const screens = document.querySelectorAll('.screen');
  const show = id => { screens.forEach(s => s.hidden = s.id !== id); const h = $(id).querySelector('h2,h1'); h && h.focus && h.focus({ preventScroll: true }); };
  const say = (id, text) => { $(id).textContent = text; };

  // Protagonista em destaque, que troca a cada poucos segundos (parado se "reduzir animações").
  const stage = $('stage-art'), stageName = $('stage-name');
  let idx = profile.char, timer;
  const paint = () => { const c = L.catalog.characters[idx]; stage.innerHTML = Avatar.render(L.getProfile().char === idx ? L.getProfile().app : c.app); stageName.textContent = `${c.nome}, ${c.titulo.toLowerCase()}`; };
  const cycle = () => { clearInterval(timer); if (!L.getSettings().reduzir) timer = setInterval(() => { idx = (idx + 1) % L.catalog.characters.length; paint(); }, 3500); };
  paint(); cycle();

  // Apelido
  const nameIn = $('nick'); nameIn.value = profile.name;
  nameIn.addEventListener('input', () => { const p = L.getProfile(); p.name = nameIn.value.trim().slice(0, 14); L.saveProfile(p); });
  const needName = () => { if (L.getProfile().name) return false; say('menu-msg', 'Escolha um apelido para entrar em uma sala.'); nameIn.focus(); return true; };

  const go = code => { location.href = '/sala/' + code; };
  const post = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: L.clientId(), ...body }) }); if (!r.ok) throw new Error(); return (await r.json()).code; };
  const fail = () => say('menu-msg', 'Não foi possível falar com o servidor. Tente novamente.');

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    say('menu-msg', ''); say('join-msg', '');
    const act = b.dataset.go;
    if (act === 'menu') show('screen-menu');
    else if (act === 'create') { if (!needName()) show('screen-create'); }
    else if (act === 'join') { if (!needName()) { show('screen-join'); $('code').focus(); } }
    else if (act === 'quick') { if (!needName()) try { go(await post('/api/quick', {})); } catch { fail(); } }
    else if (act === 'create-now') { try { go(await post('/api/rooms', { public: $('opt-public').checked })); } catch { fail(); } }
    else if (act === 'customize' || act === 'cast') Studio.open(act === 'cast' ? 'protagonista' : 'roupa', () => { idx = L.getProfile().char; paint(); });
    else show('screen-' + act);
  });

  $('join-form').addEventListener('submit', async e => {
    e.preventDefault();
    const code = $('code').value.trim().toUpperCase();
    if (code.length < 5) return say('join-msg', 'O código tem 5 letras ou números.');
    try {
      const info = await (await fetch('/api/rooms/' + code)).json();
      if (!info.exists) return say('join-msg', 'Sala não encontrada. Confira o código com o anfitrião.');
      if (info.players >= info.max) return say('join-msg', 'Esta sala já está cheia (' + info.max + ' jogadores).');
      go(code);
    } catch { say('join-msg', 'Não foi possível falar com o servidor. Tente novamente.'); }
  });

  // Configurações
  const opt = $('opt-reduce'); opt.checked = L.getSettings().reduzir;
  opt.addEventListener('change', () => { L.saveSettings({ ...L.getSettings(), reduzir: opt.checked }); cycle(); });
  if (new URLSearchParams(location.search).has('entrar')) { $('code').value = new URLSearchParams(location.search).get('entrar'); }
})();
