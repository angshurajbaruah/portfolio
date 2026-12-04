/* Anshuraj Baruah · motion script. Plain JS, no libraries. Respects reduce-motion. */
{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.22,.61,.36,1)';
const ease = t => 1 - Math.pow(1 - t, 3);
const NS = 'http://www.w3.org/2000/svg';
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* 1. contour map behind each page's opening panel */
$$('.contour').forEach(svg => {
  const rings = [];
  const build = () => {
    const W = svg.clientWidth || 1200, H = svg.clientHeight || 640;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.textContent = ''; rings.length = 0;
    const add = (cx, cy, n, step, base, accentAt) => {
      for (let i = 0; i < n; i++) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('fill', 'none');
        const acc = i === accentAt;
        p.setAttribute('stroke', acc ? '#b5651d' : '#c2c0bb');
        p.setAttribute('stroke-width', acc ? '1.3' : '1');
        p.setAttribute('opacity', acc ? '.6' : String(Math.max(.08, .5 - i * .03)));
        svg.appendChild(p);
        rings.push({ p, r: base + i * step, cx, cy });
      }
    };
    add(W * .86, H * .12, 13, 46, 40, 6);
    add(W * .06, H * .95, 6, 38, 30, -1);
  };
  const shape = (g, t) => {
    let d = '';
    for (let k = 0; k <= 64; k++) {
      const a = k / 64 * Math.PI * 2;
      const w = 1 + .08 * Math.sin(3 * a + t * .35 + g.r * .01) + .05 * Math.sin(5 * a - t * .22) + .03 * Math.sin(9 * a + g.r * .03);
      d += (k ? 'L' : 'M') + (g.cx + Math.cos(a) * g.r * w * 1.25).toFixed(1) + ' ' + (g.cy + Math.sin(a) * g.r * w).toFixed(1);
    }
    g.p.setAttribute('d', d + 'Z');
  };
  const draw = t => rings.forEach(g => shape(g, t));
  build(); draw(0);
  new ResizeObserver(() => { build(); draw(0); }).observe(svg);
  if (reduce) return;
  let on = true; const t0 = performance.now();
  new IntersectionObserver(e => { on = e[0].isIntersecting; }).observe(svg);
  let last = 0;
  const loop = now => { if (on && now - last > 33) { draw((now - t0) / 1000); last = now; } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});

/* headings: wrap words, add a hand-drawn underline */
$$('.hx').forEach(h => {
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const parts = c.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = p;
          frag.appendChild(s);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1 && !c.classList.contains('w')) walk(c);
    });
  };
  walk(h);
  const centered = getComputedStyle(h).textAlign === 'center';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'uline'); svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 200 14'); svg.setAttribute('preserveAspectRatio', 'none');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M2 8 C40 3, 70 12, 104 7 S166 3, 198 8');
  p.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.appendChild(p); h.appendChild(svg);
  const place = () => {
    const words = h.querySelectorAll('.w'); if (!words.length) return;
    const hb = h.getBoundingClientRect();
    const lastTop = words[words.length - 1].getBoundingClientRect().top;
    let l = Infinity, r = -Infinity;
    words.forEach(w => { const b = w.getBoundingClientRect(); if (Math.abs(b.top - lastTop) < 4) { l = Math.min(l, b.left); r = Math.max(r, b.right); } });
    const width = Math.max(60, (r - l) * .9);
    svg.style.width = width + 'px';
    svg.style.left = (centered ? (l - hb.left) + (r - l - width) / 2 : (l - hb.left)) + 'px';
    svg.style.setProperty('--len', String(width * 1.1));
  };
  place(); new ResizeObserver(place).observe(h);
});

/* hero entrance: words rise, name tag swings */
const hero = document.querySelector('.hero');
if (hero && !reduce) {
  $$('.hx .w', hero).forEach((w, i) => w.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 120 + i * 50, easing: EASE, fill: 'backwards' }));
  $$('.hero p', hero).forEach((p, i) => p.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 520 + i * 70, easing: EASE, fill: 'backwards' }));
  const tag = hero.querySelector('.tag');
  if (tag) tag.animate([{ opacity: 0, transform: 'rotate(-26deg) translateY(-6px)' }, { opacity: 1, transform: 'rotate(-6deg)', offset: .7 }, { opacity: 1, transform: 'rotate(-8deg)' }], { duration: 900, delay: 520, easing: EASE, fill: 'backwards' });
}

/* reveal: rise and fade, staggered inside groups */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
const targets = new Set();
$$('main > section:not(.hero):not(.close)').forEach(sec => {
  [...sec.children].forEach(ch => {
    const cards = ch.querySelectorAll('.card');
    if (cards.length) {
      [...ch.children].forEach(x => { if (!x.contains(cards[0]) && !x.classList.contains('card')) targets.add(x); });
      cards.forEach((c, i) => { c.style.transitionDelay = ''; targets.add(c); c.dataset.stag = i % 3; });
    } else targets.add(ch);
  });
});
if (!reduce) targets.forEach(el => {
  if (el.classList.contains('strata') || el.classList.contains('s2s')) return;
  el.classList.add('rv');
  if (el.dataset.stag) el.style.transitionDelay = (el.dataset.stag * 70) + 'ms';
  io.observe(el);
});
/* cards keep hover speed after they have arrived */
document.addEventListener('transitionend', e => { if (e.target.classList && e.target.classList.contains('card') && e.propertyName === 'opacity') e.target.style.transitionDelay = ''; });

/* run-once observer for illustrations */
const once = (el, fn, th = .4) => {
  if (!el) return;
  if (reduce) { fn(true); return; }
  const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { fn(false); o.disconnect(); } }, { threshold: th });
  o.observe(el);
};

/* 2. path draws itself */
const path = document.querySelector('.path');
once(path, still => {
  const line = path.querySelector('path'), chips = $$('.chip', path);
  if (still) { chips.forEach(c => c.classList.add('on')); return; }
  const L = line.getTotalLength();
  line.style.strokeDasharray = L;
  line.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1800, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
  chips.forEach((c, i) => setTimeout(() => c.classList.add('on'), 150 + i * 360));
});

/* 3. strata settle */
const strata = document.querySelector('.strata');
once(strata, () => strata.classList.add('in'), .3);

/* 4. sketch then spec */
const s2s = document.querySelector('.s2s');
once(s2s, still => {
  const steps = $$('.steps span', s2s);
  if (still) { s2s.classList.add('done'); steps.forEach(s => s.classList.add('on')); return; }
  steps[0].classList.add('on');
  $$('.sk > *', s2s).forEach((p, i) => {
    const L = p.getTotalLength(); p.style.strokeDasharray = L;
    p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 700, delay: i * 120, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
  });
  setTimeout(() => steps[1].classList.add('on'), 1000);
  setTimeout(() => { s2s.classList.add('done'); steps[2].classList.add('on'); }, 1700);
});

/* 5. numbers count up once */
$$('.num').forEach(el => {
  const txt = el.textContent.trim();
  const m = txt.match(/^([^\d]*)(\d+)(.*)$/);
  if (!m || txt.includes('→') || +m[2] === 0) return;
  const [, pre, n, suf] = m, to = +n;
  once(el, still => {
    if (still) return;
    const s = performance.now();
    const step = now => { const k = Math.min(1, (now - s) / 1100); el.textContent = pre + Math.round(to * ease(k)) + suf; if (k < 1) requestAnimationFrame(step); };
    el.textContent = pre + '0' + suf; requestAnimationFrame(step);
  }, .6);
});

/* copy email: tick draws, label answers */
$$('.copy').forEach(b => b.addEventListener('click', () => {
  const lab = b.querySelector('span');
  try { navigator.clipboard.writeText('anshuraj.chilee@gmail.com').catch(() => {}); } catch (_) {}
  b.classList.add('ok'); lab.textContent = 'Copied';
  setTimeout(() => { b.classList.remove('ok'); lab.textContent = 'Copy email'; }, 1600);
}));

/* 6. rails that follow the scroll */
const rails = [];
const ch = document.querySelector('.chapters');
if (ch) rails.push({ box: ch, fill: ch.querySelector('.fill'), items: $$('.ch', ch) });
const tl = document.querySelector('.tlist');
if (tl) rails.push({ box: tl, fill: tl.querySelector('.fill'), items: [...tl.children].filter(x => !x.classList.contains('fill')) });
if (rails.length) {
  const dots = it => it.querySelector('span[style*="border-radius: 50%"]');
  const tick = () => {
    const line = innerHeight * .6;
    rails.forEach(r => {
      const b = r.box.getBoundingClientRect();
      const k = Math.max(0, Math.min(1, (line - b.top) / b.height));
      r.fill.style.height = (reduce ? 100 : k * 100) + '%';
      r.items.forEach(it => {
        const on = reduce || it.getBoundingClientRect().top < line;
        it.classList.toggle('on', on);
        const d = dots(it); if (d) { d.style.background = on ? '#1d1d1f' : '#fff'; d.style.transition = 'background 460ms ' + EASE; }
      });
    });
  };
  addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
  addEventListener('resize', tick); tick();
}

/* screen viewer for product screens (not inside cards, which are links) */
const lb = document.getElementById('lb'), lbImg = document.getElementById('lbImg');
$$('main img.shot').forEach(img => {
  if (img.closest('a')) return;
  img.tabIndex = 0;
  const open = () => { lbImg.src = img.src; lbImg.alt = img.alt; try { lb.showModal(); } catch (_) { lb.setAttribute('open', ''); } };
  img.addEventListener('click', open);
  img.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
});
if (lb) {
  lb.querySelector('.lbx').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
}
}
