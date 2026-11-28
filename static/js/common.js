/* Utilidades compartilhadas: identidade do jogador, perfil salvo no aparelho e configurações. */
const L = (() => {
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* armazenamento bloqueado: segue sem salvar */ } },
  };
  let catalog = null;

  // Identificador anônimo do aparelho: permite reconectar à mesma vaga ao recarregar a página.
  // getRandomValues funciona mesmo em http (acesso pela rede local), ao contrário de randomUUID.
  function clientId() {
    let id = store.get('lanchinho_cid', null);
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      store.set('lanchinho_cid', id);
    }
    return id;
  }

  async function loadCatalog() {
    if (!catalog) catalog = await (await fetch('/static/data/catalog.json')).json();
    return catalog;
  }

  function getProfile() {
    const p = store.get('lanchinho_profile', null);
    if (p && p.app && catalog.characters[p.char]) return p;
    return { name: '', char: 0, app: { ...catalog.characters[0].app } };
  }
  const saveProfile = p => store.set('lanchinho_profile', p);

  const getSettings = () => ({ reduzir: false, ...store.get('lanchinho_settings', {}) });
  function saveSettings(s) { store.set('lanchinho_settings', s); applySettings(); }
  function applySettings() { document.body.classList.toggle('reduce-motion', getSettings().reduzir); }

  // Copia texto; em http (sem navigator.clipboard) usa o método antigo.
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* tenta o método antigo */ }
    const t = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* sem suporte */ }
    t.remove(); return ok;
  }

  const el = (id) => document.getElementById(id);
  return { clientId, loadCatalog, getProfile, saveProfile, getSettings, saveSettings, applySettings, copy, el, get catalog() { return catalog; } };
})();
