/* Lobby: entra na sala pelo Socket.IO e mostra os participantes em tempo real. */
(async () => {
  await L.loadCatalog(); L.applySettings(); Studio.init();
  const $ = L.el, CODE = $('room-code').textContent.trim();
  const socket = io();                      // o servidor decide o estado; aqui só exibimos
  let myPid = null, joined = false;

  const MOTIVOS = {
    nao_encontrada: 'Esta sala não existe mais. Peça um novo código ao anfitrião.',
    cheia: 'A sala está cheia. O limite é de 10 jogadores.',
    fora_da_sala: 'Você não está mais nesta sala.',
    identificador_invalido: 'Não foi possível identificar este aparelho. Recarregue a página.',
  };
  const status = (txt, ok) => { const s = $('conn'); s.textContent = txt; s.dataset.ok = ok ? '1' : '0'; };

  function join() {
    const p = L.getProfile();
    socket.emit('join', { code: CODE, client_id: L.clientId(), name: p.name, char: p.char, app: p.app });
  }
  // Pede o apelido a quem chegou por um link direto, antes de entrar.
  function start() {
    if (L.getProfile().name) return;   // com apelido salvo, o evento 'connect' entra na sala
    const dlg = $('name-gate'); dlg.hidden = false; $('gate-name').focus();
    $('gate-form').onsubmit = e => {
      e.preventDefault();
      const n = $('gate-name').value.trim().slice(0, 14); if (!n) return;
      L.saveProfile({ ...L.getProfile(), name: n }); dlg.hidden = true; if (socket.connected) join();
    };
  }

  socket.on('connect', () => { status('Conectado', true); if (joined || L.getProfile().name) join(); });
  socket.on('disconnect', () => status('Reconectando…', false));
  socket.on('joined', d => { myPid = d.pid; joined = true; });
  socket.on('game_started', () => { location.href = '/partida/' + CODE; });
  socket.on('join_error', d => {
    $('error-text').textContent = MOTIVOS[d.motivo] || 'Não foi possível entrar na sala.';
    $('error-box').hidden = false; $('lobby-main').hidden = true;
  });

  socket.on('room_state', s => {
    const n = s.players.length;
    const me = s.players.find(p => p.pid === myPid);
    $('start-game').hidden = !(me && me.host) || s.started;
    $('start-game').disabled = n < 2;
    $('lobby-hint').textContent = n < 2 ? 'Convide pelo menos mais uma pessoa para começar.' : 'Todos prontos? O anfitrião pode iniciar a partida.';
    $('count').textContent = `${n} de ${s.max} jogadores`;
    const cards = s.players.map(p => {
      const c = document.createElement('li'); c.className = 'player' + (p.online ? '' : ' offline');
      const art = document.createElement('div'); art.className = 'player-art'; art.innerHTML = Avatar.render(p.app);
      const nm = document.createElement('strong'); nm.textContent = p.name;          // textContent: nunca interpreta HTML
      const tags = document.createElement('span'); tags.className = 'tags';
      const tag = (t, k) => { const x = document.createElement('em'); x.textContent = t; x.className = k; tags.append(x); };
      if (p.host) tag('Anfitrião', 'host');
      if (p.pid === myPid) tag('Você', 'me');
      if (!p.online) tag('Reconectando', 'off');
      c.append(art, nm, tags); return c;
    });
    for (let i = n; i < s.max; i++) { const e = document.createElement('li'); e.className = 'player empty'; e.textContent = 'Vaga livre'; cards.push(e); }
    $('players').replaceChildren(...cards);
  });

  $('start-game').onclick = () => { $('lobby-error').textContent = ''; socket.emit('start_game'); };
  socket.on('game_error', d => { $('lobby-error').textContent = d.motivo === 'jogadores_insuficientes' ? 'São necessários pelo menos 2 jogadores.' : 'Somente o anfitrião pode iniciar a partida.'; });
  $('copy-code').onclick = async e => { const ok = await L.copy(CODE); e.target.textContent = ok ? 'Código copiado' : 'Copie: ' + CODE; setTimeout(() => e.target.textContent = 'Copiar código', 1800); };
  $('copy-link').onclick = async e => { const ok = await L.copy(location.href); e.target.textContent = ok ? 'Link copiado' : 'Copie o endereço da barra'; setTimeout(() => e.target.textContent = 'Copiar link', 1800); };
  $('edit').onclick = () => Studio.open('protagonista', p => socket.emit('update_profile', { name: p.name, char: p.char, app: p.app }));
  $('leave').onclick = () => { socket.emit('leave'); setTimeout(() => location.href = '/', 120); };
  start();
})();
