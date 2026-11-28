/* Desenha os personagens do LANCHINHO como SVG (sem imagens externas: leve e nítido em qualquer tela).
   Avatar.render(app) recebe a aparência {skin, hair, hairColor, outfit, c1, c2, acc, accColor}. */
const Avatar = (() => {
  const INK = '#14172e';
  let uid = 0;

  // Clareia (amt > 0) ou escurece (amt < 0) uma cor hexadecimal.
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255]
      .map(c => Math.max(0, Math.min(255, f(c))).toString(16).padStart(2, '0')).join('');
  }

  // Uniformes de futebol próprios (só combinações de cores, sem escudos nem marcas).
  const KITS = {
    fut_alvinegro:  { base: '#f5f5fa', stripe: '#14141c', dir: 'v',    shorts: '#14141c' },
    fut_rubronegro: { base: '#d6283b', stripe: '#14141c', dir: 'h',    shorts: '#14141c' },
    fut_alviverde:  { base: '#1f9d55', stripe: '#f5f5fa', dir: 'sash', shorts: '#f5f5fa' },
    fut_tricolor:   { base: '#f5f5fa', stripe: '#d6283b', dir: 'tri',  shorts: '#f5f5fa' },
    fut_azul:       { base: '#2d6bff', stripe: '#f5f5fa', dir: 'half', shorts: '#2d6bff' },
  };

  // Cabelo atrás da cabeça (volume, rabos, coque).
  function hairBack(h, c) {
    const d = shade(c, -0.22);
    return ({
      longo: `<path d="M30 46 Q28 108 40 112 L80 112 Q92 108 90 46Z" fill="${d}"/>`,
      crespo: `<circle cx="60" cy="43" r="41" fill="${d}"/>`,
      coque: `<circle cx="60" cy="15" r="12" fill="${d}"/>`,
      chiquinhas: `<circle cx="22" cy="68" r="11" fill="${d}"/><circle cx="98" cy="68" r="11" fill="${d}"/>`,
      ondulado: `<path d="M31 46 C18 66 40 78 30 96 L90 96 C80 78 102 66 89 46Z" fill="${d}"/>`,
    })[h] || '';
  }

  // Cabelo na frente (franja e laterais).
  function hairFront(h, c) {
    const cap = `<path d="M31 52 C28 14 92 14 89 52 C85 38 74 32 60 32 C46 32 35 38 31 52Z" fill="${c}"/>`;
    switch (h) {
      case 'curto': return cap;
      case 'liso': return cap + `<path d="M31 52 L31 76 L38 76 L38 46Z M89 52 L89 76 L82 76 L82 46Z" fill="${c}"/>`;
      case 'longo': return cap + `<path d="M31 52 Q29 82 36 88 L41 88 L38 44Z M89 52 Q91 82 84 88 L79 88 L82 44Z" fill="${c}"/>`;
      case 'ondulado': return cap + `<circle cx="34" cy="62" r="7" fill="${c}"/><circle cx="35" cy="77" r="7" fill="${c}"/><circle cx="86" cy="62" r="7" fill="${c}"/><circle cx="85" cy="77" r="7" fill="${c}"/>`;
      case 'cacheado': {
        let s = cap;
        for (let a = 185; a <= 355; a += 18) {
          const r = a * Math.PI / 180;
          s += `<circle cx="${(60 + 30 * Math.cos(r)).toFixed(1)}" cy="${(48 + 30 * Math.sin(r)).toFixed(1)}" r="9" fill="${c}"/>`;
        }
        return s + `<circle cx="31" cy="64" r="8" fill="${c}"/><circle cx="89" cy="64" r="8" fill="${c}"/>`;
      }
      case 'crespo': return `<path d="M32 52 C30 24 90 24 88 52 C83 41 72 38 60 38 C48 38 37 41 32 52Z" fill="${c}"/>`;
      case 'coque': return cap;
      case 'chiquinhas': return cap + `<circle cx="30" cy="60" r="4" fill="#ff5c7a"/><circle cx="90" cy="60" r="4" fill="#ff5c7a"/>`;
      case 'moicano': return `<path d="M50 32 Q51 5 60 3 Q69 5 70 32 Q60 26 50 32Z" fill="${c}"/>`;
    }
    return '';
  }

  // Acessórios que ficam atrás do corpo.
  function accBack(a, c) {
    return a === 'mochila' ? `<rect x="29" y="80" width="62" height="44" rx="13" fill="${c}"/>` : '';
  }

  // Acessórios que ficam na frente do rosto/corpo.
  function accFront(a, c) {
    const d = shade(c, -0.3);
    switch (a) {
      case 'bone': return `<path d="M30 46 C30 12 90 12 90 46Z" fill="${c}"/><path d="M58 44 H99 Q105 44 103 49.5 H58Z" fill="${d}"/>`;
      case 'chapeu': return `<ellipse cx="60" cy="36" rx="42" ry="8" fill="${shade(c, -0.12)}"/><rect x="39" y="8" width="42" height="29" rx="12" fill="${c}"/><rect x="39" y="27" width="42" height="6" fill="${d}"/>`;
      case 'oculos': return `<circle cx="49" cy="52" r="8.5" fill="#fff" fill-opacity=".28" stroke="${c}" stroke-width="2.6"/><circle cx="71" cy="52" r="8.5" fill="#fff" fill-opacity=".28" stroke="${c}" stroke-width="2.6"/><path d="M57.5 52 H62.5 M40.5 51 L33 49 M79.5 51 L87 49" stroke="${c}" stroke-width="2.4" fill="none"/>`;
      case 'visor': return `<rect x="35" y="41" width="50" height="19" rx="9.5" fill="${c}" fill-opacity=".5" stroke="${c}" stroke-width="2.4"/><path d="M42 46 H56" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
      case 'mochila': return `<path d="M44 78 V106 M76 78 V106" stroke="${d}" stroke-width="4.5" stroke-linecap="round"/>`;
      case 'fones': return `<path d="M31 52 C28 8 92 8 89 52" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><rect x="24" y="44" width="11" height="19" rx="5.5" fill="${c}"/><rect x="85" y="44" width="11" height="19" rx="5.5" fill="${c}"/>`;
      case 'antena': return `<path d="M60 24 V8" stroke="${c}" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="6" r="5" fill="${c}"/><circle cx="60" cy="6" r="9" fill="none" stroke="${c}" stroke-opacity=".4"/>`;
      case 'coracao': return `<path d="M60 119 C48 107 35 98 35 87 C35 72 54 68 60 82 C67 68 85 72 85 87 C85 99 72 109 60 119Z" fill="${c}" stroke="${d}" stroke-width="2"/>`;
      case 'pincel': return `<g transform="rotate(35 60 100)"><rect x="56" y="76" width="8" height="43" rx="3" fill="${c}"/><path d="M56 76 L60 61 L64 76Z" fill="#f5d6a2"/></g>`;
      case 'bola': return `<circle cx="92" cy="112" r="13" fill="#f5f5fa" stroke="${c}" stroke-width="3"/><path d="M92 104 L98 109 L96 117 L88 117 L86 109Z" fill="${c}"/>`;
      case 'chuteira': return `<path d="M80 112 Q90 111 94 120 L106 124 Q109 132 100 133 H78 Q72 130 76 123Z" fill="${c}" stroke="${d}" stroke-width="2"/>`;
      case 'coroa': return `<path d="M41 30 L44 9 L53 22 L60 5 L67 22 L76 9 L79 30Z" fill="${c}"/><circle cx="60" cy="14" r="2.6" fill="#fff" opacity=".8"/>`;
    }
    return '';
  }

  // Corpo, roupa e mangas. Retorna {torso, sleeve (cor), sleeveLen, legs ('pants'|'shorts'|'skin'), legColor}.
  function outfit(o, c1, c2, skin) {
    const T = (fill) => `<rect x="36" y="74" width="48" height="50" rx="16" fill="${fill}"/>`;
    const kit = KITS[o];
    if (kit) {
      const id = 'k' + (++uid);
      const clip = `<clipPath id="${id}"><rect x="36" y="74" width="48" height="50" rx="16"/></clipPath>`;
      let p = '';
      if (kit.dir === 'v') for (const x of [40, 52, 64, 76]) p += `<rect x="${x}" y="74" width="6" height="50"/>`;
      if (kit.dir === 'h') for (const y of [80, 92, 104, 116]) p += `<rect x="36" y="${y}" width="48" height="6"/>`;
      if (kit.dir === 'sash') p = `<path d="M36 78 L84 108 L84 122 L36 94Z"/>`;
      if (kit.dir === 'tri') p = `<rect x="36" y="90" width="48" height="8"/><rect x="36" y="98" width="48" height="8" fill="#14141c"/>`;
      if (kit.dir === 'half') p = `<rect x="60" y="74" width="24" height="50"/>`;
      return { torso: `${clip}${T(kit.base)}<g clip-path="url(#${id})" fill="${kit.stripe}">${p}</g><path d="M50 74 L60 86 L70 74Z" fill="${kit.stripe}"/>`,
               sleeve: kit.base, len: 20, legs: 'shorts', legColor: kit.shorts };
    }
    switch (o) {
      case 'social': return { torso: `${T(c1)}<path d="M49 73 L60 91 L71 73 L66 71 L60 80 L54 71Z" fill="#fff"/><path d="M58 83 H62 L64 106 L60 111 L56 106Z" fill="${c2}"/><circle cx="60" cy="116" r="1.6" fill="${shade(c1, -0.4)}"/>`, sleeve: c1, len: 44, legs: 'pants', legColor: '#2b2f55' };
      case 'jaqueta': return { torso: `${T(c1)}<path d="M60 76 V124" stroke="${c2}" stroke-width="3"/><path d="M40 106 H52 M68 106 H80" stroke="${shade(c1, -0.35)}" stroke-width="3" stroke-linecap="round"/><path d="M48 74 L60 84 L72 74" fill="none" stroke="${shade(c1, -0.35)}" stroke-width="5" stroke-linejoin="round"/>`, sleeve: c1, len: 44, legs: 'pants', legColor: '#2b2f55' };
      case 'esporte': return { torso: `${T(c1)}<rect x="36" y="86" width="7" height="38" fill="${c2}"/><rect x="77" y="86" width="7" height="38" fill="${c2}"/><text x="60" y="110" font-family="Arial,sans-serif" font-size="22" font-weight="800" text-anchor="middle" fill="${c2}">10</text>`, sleeve: c1, len: 20, legs: 'shorts', legColor: c2 };
      case 'casual': return { torso: `${T(c1)}<path d="M44 74 Q60 94 76 74 Q60 80 44 74Z" fill="${shade(c1, -0.3)}"/><path d="M47 108 H73 L69 121 H51Z" fill="${shade(c1, -0.2)}"/><path d="M56 84 V96 M64 84 V96" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`, sleeve: c1, len: 44, legs: 'pants', legColor: c2 };
      case 'futurista': return { torso: `${T(c1)}<path d="M44 84 H76 M60 84 V118" stroke="#fff" stroke-width="2" opacity=".75" fill="none"/><circle cx="60" cy="98" r="6" fill="${c2}"/><circle cx="60" cy="98" r="9.5" fill="none" stroke="${c2}" stroke-opacity=".55" stroke-width="2"/><circle cx="38" cy="80" r="6" fill="${c2}"/><circle cx="82" cy="80" r="6" fill="${c2}"/>`, sleeve: c1, len: 44, legs: 'pants', legColor: shade(c1, -0.55) };
      case 'vestido': return { torso: `${T(c1)}<path d="M40 108 L80 108 L93 140 L27 140Z" fill="${c1}"/><rect x="38" y="104" width="44" height="6" rx="3" fill="${c2}"/>`, sleeve: c1, len: 18, legs: 'skin', legColor: skin };
      default: return { torso: `${T(c1)}<path d="M50 74 Q60 85 70 74Z" fill="${shade(c1, -0.3)}"/><rect x="36" y="112" width="48" height="4" fill="${c2}" opacity=".85"/>`, sleeve: c1, len: 20, legs: 'pants', legColor: '#2b2f55' }; // camiseta
    }
  }

  function render(a) {
    const skin = a.skin, skinD = shade(skin, -0.14);
    const o = outfit(a.outfit, a.c1, a.c2, skin);
    const legH = o.legs === 'shorts' ? 18 : 38;
    // Braço: pele + manga (curta ou longa) + mão; levemente aberto para os lados.
    const arm = (x, rot) => `<g transform="rotate(${rot} ${x + 7} 82)"><rect x="${x}" y="78" width="14" height="46" rx="7" fill="${skin}"/><rect x="${x}" y="78" width="14" height="${o.len}" rx="7" fill="${o.sleeve}"/><circle cx="${x + 7}" cy="125" r="7.5" fill="${skin}"/></g>`;
    const leg = x => `<rect x="${x}" y="114" width="17" height="40" rx="8" fill="${skin}"/>` +
      (o.legs === 'skin' ? '' : `<rect x="${x - 1}" y="114" width="19" height="${legH + 6}" rx="8" fill="${o.legColor}"/>`) +
      `<ellipse cx="${x + 8.5}" cy="156" rx="11" ry="6" fill="#e8ecff"/><ellipse cx="${x + 8.5}" cy="159" rx="11" ry="2.6" fill="${INK}" opacity=".55"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170" role="img" aria-hidden="true" focusable="false">` +
      `<ellipse cx="60" cy="162" rx="34" ry="5" fill="#000" opacity=".35"/>` +
      accBack(a.acc, a.accColor) + hairBack(a.hair, a.hairColor) +
      leg(41) + leg(62) + arm(24, 9) + arm(82, -9) +
      `<rect x="52" y="68" width="16" height="12" fill="${skinD}"/>` +
      o.torso + accFront(a.acc === 'mochila' ? 'mochila' : '', a.accColor) +
      `<circle cx="32" cy="53" r="5.5" fill="${skin}"/><circle cx="88" cy="53" r="5.5" fill="${skin}"/>` +
      `<ellipse cx="60" cy="48" rx="29" ry="27.5" fill="${skin}"/>` +
      `<ellipse cx="49" cy="52" rx="4.2" ry="5.2" fill="#fff"/><circle cx="50" cy="53" r="2.8" fill="${INK}"/><circle cx="51" cy="51.6" r=".95" fill="#fff"/>` +
      `<ellipse cx="71" cy="52" rx="4.2" ry="5.2" fill="#fff"/><circle cx="70" cy="53" r="2.8" fill="${INK}"/><circle cx="71" cy="51.6" r=".95" fill="#fff"/>` +
      `<path d="M43.5 44 Q49 41 54.5 44 M65.5 44 Q71 41 76.5 44" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
      `<path d="M52 63 Q60 70 68 63" stroke="${INK}" stroke-width="2.3" fill="none" stroke-linecap="round"/>` +
      `<circle cx="42" cy="61" r="4" fill="#ff5c7a" opacity=".25"/><circle cx="78" cy="61" r="4" fill="#ff5c7a" opacity=".25"/>` +
      hairFront(a.hair, a.hairColor) + (a.acc !== 'mochila' ? accFront(a.acc, a.accColor) : '') +
      `</svg>`;
  }

  return { render, shade };
})();
if (typeof module !== 'undefined') module.exports = Avatar;
