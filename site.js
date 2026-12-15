(function () {
  function redirectProject() {
    var old = /^#project\/([a-z-]+)$/.exec(location.hash);
    if (old && document.querySelector('a[href="p/' + old[1] + '.html"]')) {
      location.replace('p/' + old[1] + '.html');
    }
  }
  redirectProject();
  window.addEventListener('hashchange', redirectProject);

  var hero = document.querySelector('.opening .leadshot');
  if (hero) {
    function previewFailed() { hero.parentElement.classList.add('failed'); }
    hero.addEventListener('error', previewFailed);
    if (hero.complete && !hero.naturalWidth) previewFailed();
  }
  var root = document.documentElement;

  // Theme: a saved choice wins; otherwise follow the system setting.
  var toggle = document.querySelector('.theme');
  var media = matchMedia('(prefers-color-scheme: dark)');
  function saved() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  function show(theme) {
    root.dataset.theme = theme;
    if (toggle) toggle.setAttribute('aria-pressed', String(theme === 'dark'));
  }
  show(root.dataset.theme);
  media.addEventListener('change', function () { if (!saved()) show(media.matches ? 'dark' : 'light'); });
  if (toggle) toggle.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    show(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  if (toggle) toggle.disabled = false;

  var answer = document.querySelector('.guide details');
  // Language switch: the other language opens at the same place on the page.
  function marks() { return Array.prototype.slice.call(document.querySelectorAll('main [id], main section, main .captures, footer')); }
  var lang = document.querySelector('.language');
  if (lang) lang.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    var spot = { y: 0 };
    if (scrollY > 0) {
      var list = marks();
      for (var i = 0; i < list.length; i++) {
        var r = list[i].getBoundingClientRect();
        if (r.bottom > 0) { spot = { y: scrollY, id: list[i].id, i: i, top: r.top }; break; }
      }
    }
    if (answer && answer.open) spot.answer = lang.pathname;
    var current = document.querySelector('[data-demo] [aria-pressed="true"]');
    if (current) spot.slide = Array.prototype.indexOf.call(current.parentElement.children, current);
    try { sessionStorage.setItem('lang-switch', JSON.stringify(spot)); } catch (err) {}
  });
  var spot = null;
  try { spot = JSON.parse(sessionStorage.getItem('lang-switch')); sessionStorage.removeItem('lang-switch'); } catch (e) {}
  // Restore the gallery before measuring the translated page.
  if (answer && spot && spot.answer === location.pathname) answer.open = true;
  initGallery(spot && spot.slide);
  if (spot && spot.y) {
    var list = marks();
    var el = (spot.id && document.getElementById(spot.id)) || list[spot.i];
    scrollTo(0, el ? scrollY + el.getBoundingClientRect().top - spot.top : spot.y);
  }
  if (root.classList.contains('lang-in')) setTimeout(function () { root.classList.remove('lang-in'); }, 400);

  // Email: one control copies the address; if the clipboard is unavailable, the address is selected to copy by hand.
  var copy = document.querySelector('.copy-email');
  if (copy) {
    var label = copy.querySelector('.copy-label');
    var status = document.querySelector('.copy-status');
    var original = label.textContent;
    var reset;
    var manual = function () {
      var range = document.createRange();
      range.selectNodeContents(copy.querySelector('.address'));
      var selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = original;
      status.textContent = copy.dataset.manual;
    };
    copy.addEventListener('click', function () {
      clearTimeout(reset);
      if (!navigator.clipboard || !navigator.clipboard.writeText) return manual();
      navigator.clipboard.writeText(copy.dataset.copy).then(function () {
        label.textContent = copy.dataset.done;
        status.textContent = copy.dataset.msg;
        reset = setTimeout(function () {
          label.textContent = original;
          status.textContent = '';
        }, 2400);
      }, manual);
    });
    label.disabled = false;
  }

  // Only fixed action names and public project IDs leave the component.
  function signal(action, project) {
    window.dispatchEvent(new CustomEvent('portfolio-action', { detail: { action: action, project: project } }));
  }
  var path = location.pathname.match(/\/p\/([a-z-]+)\.html$/);
  var page = path ? path[1].replace(/^guide-/, '') : 'home';
  function initGallery(slide) {
    var controls = document.querySelector('[data-demo]');
    if (!controls) return;
    var gallery = controls.nextElementSibling;
    var figures = gallery.querySelectorAll('figure');
    var links = controls.querySelectorAll('a');
    if (!links.length || links.length !== figures.length) return;
    var buttons = Array.from(links, function (link) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = link.textContent;
      var focused = link === document.activeElement;
      link.replaceWith(button);
      if (focused) button.focus({ preventScroll: true });
      return button;
    });
    function show(index) {
      figures.forEach(function (figure, n) {
        figure.hidden = index !== n;
        buttons[n].setAttribute('aria-pressed', String(index === n));
      });
    }
    buttons.forEach(function (button, n) {
      button.addEventListener('click', function () {
        if (button.getAttribute('aria-pressed') === 'true') return;
        // Reserve only the space needed to keep the current scroll position.
        var box = gallery.getBoundingClientRect();
        var below = document.body.getBoundingClientRect().bottom - box.bottom;
        var needed = Math.max(0, document.documentElement.clientHeight - box.top - below);
        gallery.style.minHeight = Math.min(box.height, Math.ceil(needed)) + 'px';
        controls.classList.add('changed');
        show(n);
        if (/^#slide-\d+$/.test(location.hash)) {
          history.replaceState(history.state, '', '#' + figures[n].id);
        }
        signal('compare', page);
      });
    });
    function fromHash() {
      var index = Array.prototype.findIndex.call(figures, function (figure) {
        return '#' + figure.id === location.hash;
      });
      if (index >= 0) show(index);
    }
    show(Number.isInteger(slide) && buttons[slide] ? slide : 0);
    fromHash();
    window.addEventListener('hashchange', fromHash);
    var width = gallery.clientWidth;
    window.addEventListener('resize', function () {
      if (width !== gallery.clientWidth) {
        width = gallery.clientWidth;
        gallery.style.minHeight = '';
      }
    });
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest('main a');
    if (!link) return;
    var match = link.pathname.match(/\/p\/([a-z-]+)\.html$/);
    if (match && link.origin === location.origin) signal(match[1].startsWith('guide-') ? 'guide' : 'case', match[1].replace(/^guide-/, ''));
    else if (link.origin !== location.origin) {
      var action = link.hostname === 'github.com' ? 'code' : link.hostname === 'apps.apple.com' ? 'store' : 'product';
      signal(action, link.closest('#jobfit') ? 'jobfit' : page);
    }
  });
})();
