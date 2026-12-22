/* Shubham Bhardwaj — portfolio interactions. Plain JS, no framework. */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var desktop = function () { return finePointer && window.innerWidth > 760; };

  /* ---------- Nav: glass after 40px + progress bar ---------- */
  var nav = document.getElementById('nav');
  var progress = document.getElementById('progress');
  function onScroll() {
    var y = window.scrollY || 0;
    nav.classList.toggle('scrolled', y > 40);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Name strip: duplicate content for a seamless 34s loop ---------- */
  var track = document.getElementById('marksTrack');
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- Rotating word, every 2.3s ---------- */
  var words = ['lead engines', 'ad campaigns', 'AI agents', 'websites', 'search traffic', 'video ads'];
  var rot = document.getElementById('rotWord');
  var wi = 0;
  if (rot && !reduceMotion) {
    setInterval(function () {
      rot.classList.add('swap');
      setTimeout(function () {
        wi = (wi + 1) % words.length;
        rot.textContent = words[wi];
        rot.classList.remove('swap');
      }, 250);
    }, 2300);
  }

  /* ---------- Cursor glow, 520px indigo, slight lag ---------- */
  var glow = document.getElementById('cursorGlow');
  var hero = document.querySelector('.hero');
  if (glow && hero && desktop() && !reduceMotion) {
    var tx = 0, ty = 0, gx = 0, gy = 0, raf = null;
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    function tick() {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.left = gx + 'px'; glow.style.top = gy + 'px';
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) raf = requestAnimationFrame(tick);
      else raf = null;
    }
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- About: word-by-word reveal tied to scroll ---------- */
  var about = document.getElementById('aboutText');
  if (about) {
    var nodes = Array.prototype.slice.call(about.childNodes);
    about.innerHTML = '';
    var wordSpans = [];
    nodes.forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/\s+/).filter(Boolean).forEach(function (w) {
          var s = document.createElement('span');
          s.className = 'w'; s.textContent = w;
          about.appendChild(s); about.appendChild(document.createTextNode(' '));
          wordSpans.push(s);
        });
      } else if (node.nodeType === 1) {
        node.textContent.split(/\s+/).filter(Boolean).forEach(function (w) {
          var s = document.createElement('span');
          s.className = 'w';
          var b = document.createElement('b'); b.textContent = w;
          s.appendChild(b);
          about.appendChild(s); about.appendChild(document.createTextNode(' '));
          wordSpans.push(s);
        });
      }
    });
    if (reduceMotion) {
      wordSpans.forEach(function (s) { s.style.opacity = 1; s.style.filter = 'none'; });
    } else {
      var ticking = false;
      var total = wordSpans.length;
      function paintAbout() {
        ticking = false;
        var r = about.getBoundingClientRect();
        var vh = window.innerHeight;
        var p = (vh * 0.85 - r.top) / (r.height + vh * 0.25);
        p = Math.max(0, Math.min(1, p));
        for (var i = 0; i < total; i++) {
          var v = Math.max(0.13, Math.min(1, p * (total + 4) - i));
          wordSpans[i].style.opacity = v;
          wordSpans[i].style.filter = 'blur(' + ((1 - v) * 7).toFixed(1) + 'px)';
        }
      }
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(paintAbout); }
      }, { passive: true });
      paintAbout();
    }
  }

  /* ---------- Count-up: 1.6s, once, at 12% visible ---------- */
  function formatCount(el, value) {
    var d = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var grouped = el.getAttribute('data-group') === '1';
    var num = value.toFixed(d);
    if (grouped) num = Math.round(value).toLocaleString('en-IN');
    return (el.getAttribute('data-prefix') || '') + num + (el.getAttribute('data-suffix') || '');
  }
  function runCount(el) {
    var target = parseFloat(el.getAttribute('data-target'));
    if (reduceMotion) { el.textContent = formatCount(el, target); return; }
    var start = null, dur = 1600;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(el, target * eased);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = formatCount(el, target);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('.count');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    counters.forEach(function (el) { co.observe(el); });
  } else {
    counters.forEach(runCount);
  }

  /* ---------- Section labels: scramble ~0.5s when they enter ---------- */
  var glyphs = '!<>-_\\/[]{}—=+*^?#01';
  function scramble(el) {
    var final = el.getAttribute('data-final') || el.textContent;
    el.setAttribute('data-final', final);
    if (reduceMotion) return;
    var start = null, dur = 500;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var out = '';
      for (var i = 0; i < final.length; i++) {
        out += (final[i] === ' ' || p > i / final.length + 0.25)
          ? final[i]
          : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = final;
    }
    requestAnimationFrame(frame);
  }
  var labels = document.querySelectorAll('[data-scramble]');
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { scramble(en.target); so.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    labels.forEach(function (el) { so.observe(el); });
  }

  /* ---------- Results tabs (arrow keys work) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
  function selectTab(tab, focusIt) {
    tabs.forEach(function (t, i) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
    if (focusIt) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); selectTab(tabs[n], true); }
    });
  });
  selectTab(tabs[0], false); // hide inactive panels (no-JS shows all four stacked)

  /* ---------- Services accordion: first open, one at a time ---------- */
  var svcs = Array.prototype.slice.call(document.querySelectorAll('.svc'));
  var svcBtns = svcs.map(function (s) { return s.querySelector('.svc-btn'); });
  function setSvc(btn, open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.closest('.svc').classList.toggle('open', open);
  }
  svcBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      svcBtns.forEach(function (b) { setSvc(b, false); });
      if (willOpen) setSvc(btn, true);
    });
  });
  svcBtns.forEach(function (b, i) { setSvc(b, i === 0); });

  /* ---------- Proof lightbox ---------- */
  var cards = Array.prototype.slice.call(document.querySelectorAll('.proof-open'));
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbTitle = document.getElementById('lbTitle');
  var lbCaption = document.getElementById('lbCaption');
  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');
  var lbIndex = 0, lastFocus = null;
  function showLb(i) {
    lbIndex = (i + cards.length) % cards.length;
    var c = cards[lbIndex];
    lbImg.src = c.getAttribute('data-full');
    lbImg.alt = c.getAttribute('data-title');
    lbTitle.textContent = c.getAttribute('data-title');
    lbCaption.textContent = c.getAttribute('data-caption');
  }
  function openLb(i, opener) {
    lastFocus = opener || document.activeElement;
    showLb(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  cards.forEach(function (c, i) {
    c.addEventListener('click', function () { openLb(i, c); });
  });
  lbClose.addEventListener('click', closeLb);
  lbPrev.addEventListener('click', function () { showLb(lbIndex - 1); });
  lbNext.addEventListener('click', function () { showLb(lbIndex + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    else if (e.key === 'ArrowRight') showLb(lbIndex + 1);
  });

  /* ---------- Card tilt, up to 5deg, desktop only ---------- */
  if (desktop() && !reduceMotion) {
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var rx = ((e.clientY - r.top) / r.height - 0.5) * -5;
        var ry = ((e.clientX - r.left) / r.width - 0.5) * 5;
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }

  /* ---------- Magnetic buttons, desktop only ---------- */
  if (desktop() && !reduceMotion) {
    document.querySelectorAll('.magnetic').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        btn.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---------- Line mesh canvas: 30 wavy lines, animate only while visible ---------- */
  var canvas = document.getElementById('mesh');
  var services = document.getElementById('services');
  if (canvas && services) {
    var ctx = canvas.getContext('2d');
    var lines = [], running = false, t = 0, rafId = null;
    for (var l = 0; l < 30; l++) {
      lines.push({ y: l / 29, amp: 6 + Math.random() * 14, speed: 0.2 + Math.random() * 0.5, phase: Math.random() * Math.PI * 2 });
    }
    function sizeCanvas() {
      var r = services.getBoundingClientRect();
      canvas.width = r.width; canvas.height = r.height;
    }
    function draw() {
      if (!running) return;
      t += 0.008;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 1;
      lines.forEach(function (ln, i) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(143,136,255,' + (0.05 + (i % 5) * 0.012) + ')';
        var baseY = ln.y * canvas.height;
        for (var x = 0; x <= canvas.width; x += 14) {
          var y = baseY + Math.sin(x / 160 + t * ln.speed * 4 + ln.phase) * ln.amp;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      rafId = requestAnimationFrame(draw);
    }
    function startMesh() { if (!running && !reduceMotion) { running = true; sizeCanvas(); draw(); } }
    function stopMesh() { running = false; if (rafId) cancelAnimationFrame(rafId); }
    if ('IntersectionObserver' in window) {
      var mo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) startMesh(); else stopMesh(); });
      }, { threshold: 0.05 });
      mo.observe(services);
    } else if (!reduceMotion) { sizeCanvas(); running = true; draw(); }
    window.addEventListener('resize', function () { if (running) sizeCanvas(); });
  }

  /* ---------- Videos: poster first, load + play only on click ---------- */
  document.querySelectorAll('.video-frame').forEach(function (frame) {
    var btn = frame.querySelector('.play-btn');
    var video = frame.querySelector('video');
    var loaded = false;
    function play() {
      document.querySelectorAll('.video-frame.playing video').forEach(function (v) {
        if (v !== video) { v.pause(); v.closest('.video-frame').classList.remove('playing'); }
      });
      if (!loaded) {
        video.src = frame.getAttribute('data-src');
        video.load();
        loaded = true;
      }
      frame.classList.add('playing');
      video.hidden = false;
      video.play().catch(function () { /* user gesture required; controls remain */ });
    }
    btn.addEventListener('click', play);
    video.addEventListener('ended', function () { frame.classList.remove('playing'); });
  });

  /* ---------- Copy email ---------- */
  var copyBtn = document.getElementById('copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = 'mr.bhardwaj9913@gmail.com';
      function done() {
        copyBtn.textContent = 'Copied';
        setTimeout(function () { copyBtn.textContent = 'Copy email'; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { fallbackCopy(email, done); });
      } else fallbackCopy(email, done);
    });
    function fallbackCopy(text, done) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* clipboard unavailable */ }
      document.body.removeChild(ta);
    }
  }
})();
