(function () {
  var old = /^#project\/([a-z-]+)$/.exec(location.hash);
  if (old && document.querySelector('a[href="p/' + old[1] + '.html"]')) return location.replace('p/' + old[1] + '.html');
  var root = document.documentElement;
  var toggle = document.querySelector('.tg');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      var apply = function () { root.dataset.theme = next; };
      if (document.startViewTransition) document.startViewTransition(apply); else apply();
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // Home list: rows fade in where scroll-driven animation is missing (CSS hides them until .in is set).
  var rows = document.querySelectorAll('.it');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.25 });
    rows.forEach(function (r) { io.observe(r); });
  } else {
    rows.forEach(function (r) { r.classList.add('in'); });
  }

  // Home list: the last projects fold behind one toggle.
  var tog = document.querySelector('.tog');
  var more = document.getElementById('more');
  if (tog && more) {
    var label = tog.querySelector('span');
    var set = function (open) {
      more.classList.toggle('on', open);
      more.inert = !open;
      tog.setAttribute('aria-expanded', String(open));
      label.textContent = open ? tog.dataset.less : tog.dataset.more;
      if (open) more.querySelectorAll('.it').forEach(function (r) { r.classList.add('in'); });
    };
    tog.addEventListener('click', function () { set(tog.getAttribute('aria-expanded') !== 'true'); });
    set(false);
  }

  document.querySelectorAll('[data-copy]').forEach(function (button) {
    var box = button.closest('.contact');
    var text = button.querySelector('span') || button;
    var label = text.textContent;
    var status = box && box.querySelector('[role=status]');
    function select() {
      var addr = box && box.querySelector('.addr');
      if (!addr) return;
      var range = document.createRange();
      range.selectNodeContents(addr);
      var selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    button.addEventListener('click', function () {
      if (!navigator.clipboard) return select();
      navigator.clipboard.writeText(button.dataset.copy).then(function () {
        text.textContent = button.dataset.done;
        if (status) status.textContent = button.dataset.msg;
        setTimeout(function () {
          text.textContent = label;
          if (status) status.textContent = '';
        }, 1600);
      }, select);
    });
  });
})();
