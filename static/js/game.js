/* Partida multiplayer: servidor é a fonte de verdade para posições e papéis. */
(async () => {
  const code = location.pathname.split('/').pop().toUpperCase();
  const socket = io();
  const $ = id => document.getElementById(id);
  const keys = new Set();
  let myPid = null, myRole = 'tripulante', state = null, x = 50, y = 50, lastSent = 0;
  const status = t => $('game-status').textContent = t;
  const profile = (() => { try { return JSON.parse(localStorage.getItem('lanchinho_profile')) || {}; } catch { return {}; } })();
  const clientId = (() => { try { return JSON.parse(localStorage.getItem('lanchinho_cid')); } catch { return null; } })();
  const safe = v => String(v || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function join() {
    if (!clientId) { status('Identificador local não encontrado. Volte ao menu e entre novamente.'); return; }
    socket.emit('join', {code, client_id:clientId, name:profile.name || 'Tripulante', char:profile.char || 0, app:profile.app || {}});
  }
  socket.on('connect', join);
  socket.on('joined', d => { myPid = d.pid; status('Conectado à Estação Nebulosa.'); });
  socket.on('your_role', d => {
    myRole = d.role;
    $('role-pill').textContent = myRole === 'impostor' ? 'IMPOSTOR' : 'TRIPULANTE';
    $('role-pill').classList.toggle('is-impostor', myRole === 'impostor');
    $('mission-title').textContent = myRole === 'impostor' ? 'Sabote a missão' : 'Explore a estação';
    $('mission-text').textContent = myRole === 'impostor' ? 'Misture-se à tripulação e não revele sua identidade.' : 'Observe a estação e fique atento a qualquer comportamento suspeito.';
  });
  socket.on('join_error', d => status(d.motivo === 'nao_encontrada' ? 'Esta sala não existe mais.' : 'Não foi possível entrar na partida.'));
  socket.on('disconnect', () => status('Conexão perdida. Tentando reconectar...'));
  socket.on('game_state', render);
  socket.on('room_state', render);
  function render(s) {
    state = s;
    $('online-count').textContent = s.players.filter(p => p.online).length + ' conectados';
    const layer = $('player-layer');
    layer.replaceChildren();
    const list = $('crew-list'); list.replaceChildren();
    s.players.forEach(p => {
      const el = document.createElement('div');
      el.className = 'game-player' + (p.pid === myPid ? ' mine' : '');
      el.style.left = p.x + '%'; el.style.top = p.y + '%';
      el.innerHTML = Avatar.render(p.app) + '<span>' + safe(p.name) + '</span>';
      layer.append(el);
      const li = document.createElement('li');
      li.innerHTML = '<span class="crew-dot"></span><span>' + safe(p.name) + '</span>' + (p.host ? '<em>HOST</em>' : '');
      list.append(li);
      if (p.pid === myPid) { x = p.x; y = p.y; }
    });
  }
  function move(dx,dy) {
    if (!state || !myPid) return;
    x = Math.max(4,Math.min(96,x+dx)); y = Math.max(8,Math.min(92,y+dy));
    const now = performance.now();
    if (now-lastSent > 45) { socket.emit('move',{x,y}); lastSent=now; }
  }
  const down = e => { const k=e.key.toLowerCase(); if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { e.preventDefault(); keys.add(k); } };
  const up = e => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown',down); window.addEventListener('keyup',up); window.addEventListener('blur',()=>keys.clear());
  setInterval(() => {
    let dx=0,dy=0;
    if(keys.has('w')||keys.has('arrowup')) dy-=1.1;
    if(keys.has('s')||keys.has('arrowdown')) dy+=1.1;
    if(keys.has('a')||keys.has('arrowleft')) dx-=1.1;
    if(keys.has('d')||keys.has('arrowright')) dx+=1.1;
    if(dx||dy) move(dx,dy);
  },50);
  document.querySelectorAll('[data-dir]').forEach(b => {
    const vec={up:[0,-1.2],down:[0,1.2],left:[-1.2,0],right:[1.2,0]};
    let timer;
    const start=e=>{e.preventDefault(); const [dx,dy]=vec[b.dataset.dir]; move(dx,dy); timer=setInterval(()=>move(dx,dy),65);};
    const stop=()=>clearInterval(timer);
    b.addEventListener('pointerdown',start); ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,stop));
  });
  $('back-lobby').onclick=()=>location.href='/sala/'+code;
})();
