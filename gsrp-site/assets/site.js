(function () {
  var C = window.GSRP || {};

  /* links that come from config.js */
  document.querySelectorAll('[data-link]').forEach(function (a) {
    if (C[a.dataset.link]) a.href = C[a.dataset.link];
  });
  document.querySelectorAll('[data-apply]').forEach(function (a) {
    var url = C.apply && C.apply[a.dataset.apply];
    if (url) a.href = url;
  });

  /* mobile menu */
  var menu = document.querySelector('.menu'), links = document.getElementById('links');
  if (menu && links) {
    menu.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menu.setAttribute('aria-expanded', open);
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { links.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* rule tabs */
  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on);
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    });
  });

  /* live Discord member count */
  var members = document.getElementById('stat-members'), online = document.getElementById('stat-online');
  if ((members || online) && C.inviteCode) {
    fetch('https://discord.com/api/v9/invites/' + C.inviteCode + '?with_counts=true')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
        if (members && d.approximate_member_count) members.textContent = fmt(d.approximate_member_count);
        if (online && d.approximate_presence_count) online.textContent = fmt(d.approximate_presence_count);
      })
      .catch(function () { /* keep the dashes */ });
  }

  /* countdown to Christmas */
  var cd = document.getElementById('countdown');
  if (cd) {
    var now = new Date(), y = now.getFullYear();
    var xmas = new Date(y, 11, 25), today = new Date(y, now.getMonth(), now.getDate());
    var days = Math.round((xmas - today) / 86400000);
    if (days > 1) cd.textContent = days + ' days until Christmas';
    else if (days === 1) cd.textContent = 'Christmas is tomorrow';
    else if (days === 0) cd.textContent = 'Merry Christmas from Georgia State Roleplay!';
    else cd.parentNode.style.display = 'none';
  }

  /* chain of command: assets/staff.json is written by the Discord bot; config.js is the fallback */
  var staffRoot = document.getElementById('staff-root');
  function readable(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#e9c35b';
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = 0;
    var lum = function () { return 0.299 * r + 0.587 * g + 0.114 * b; };
    while (lum() < 150 && t < 12) { r += (255 - r) * .2; g += (255 - g) * .2; b += (255 - b) * .2; t++; }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function renderCOC(groups) {
    staffRoot.textContent = '';
    groups.forEach(function (g) {
      var panel = el('div', 'coc-group');
      panel.appendChild(el('h3', 'coc-title', g.name));
      g.ranks.forEach(function (rank) {
        var row = el('div', 'coc-rank');
        var label = el('div', 'coc-label');
        var color = readable(rank.color);
        var dot = el('i'); dot.style.background = color;
        var name = el('span', null, rank.name); name.style.color = color;
        label.appendChild(dot); label.appendChild(name);
        var people = el('div', 'coc-people');
        rank.members.forEach(function (m) {
          var chip = el('div', 'coc-person');
          if (m.avatar) {
            var img = el('img'); img.src = m.avatar; img.alt = ''; img.loading = 'lazy'; img.width = 32; img.height = 32;
            chip.appendChild(img);
          } else {
            chip.appendChild(el('span', 'avatar', (m.name || '?').charAt(0).toUpperCase()));
          }
          chip.appendChild(el('b', null, m.name));
          people.appendChild(chip);
        });
        row.appendChild(label); row.appendChild(people); panel.appendChild(row);
      });
      staffRoot.appendChild(panel);
    });
  }
  function renderFallback() {
    if (!C.staff) return;
    var groups = {}, order = [];
    C.staff.forEach(function (s) {
      if (!groups[s.group]) { groups[s.group] = { name: s.group, ranks: [] }; order.push(s.group); }
      groups[s.group].ranks.push({ name: s.role, color: null, members: [{ name: s.name }] });
    });
    renderCOC(order.map(function (k) { return groups[k]; }));
  }
  if (staffRoot) {
    fetch('assets/staff.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) { if (d && d.groups && d.groups.length) renderCOC(d.groups); else renderFallback(); })
      .catch(renderFallback);
  }

  /* snow */
  var canvas = document.getElementById('snow');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canvas && !calm) {
    var ctx = canvas.getContext('2d'), flakes = [], W = 0, H = 0, raf;
    var resize = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); window.addEventListener('resize', resize);
    var count = W < 700 ? 45 : 90;
    for (var i = 0; i < count; i++) flakes.push({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + .8,
      v: Math.random() * .8 + .4, s: Math.random() * Math.PI * 2, d: Math.random() * .6 + .2
    });
    var frame = function () {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      flakes.forEach(function (f) {
        f.s += .012; f.y += f.v; f.x += Math.sin(f.s) * f.d;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      });
      raf = requestAnimationFrame(frame);
    };
    frame();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) cancelAnimationFrame(raf); else frame();
    });
  }
})();
