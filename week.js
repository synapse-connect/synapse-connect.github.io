// The week board on the homepage: a working sample of Find a time.
// Marcus is made up. Like the app, it shows at most three shared times and never his whole week.
(function () {
  var root = document.querySelector('.week-inner');
  if (!root) return;
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var PARTS = ['morning', 'afternoon', 'evening'];
  // Slot number = part of day * 7 + day, the order the buttons are in.
  var MARCUS = [6, 8, 11, 16, 17, 19];
  var SHIFTS = { days: [6, 10, 12, 13, 16, 17, 19], nights: [7, 8, 9, 12, 13, 16, 18], rotating: [1, 6, 11, 13, 16], clear: [] };

  var slots = Array.prototype.slice.call(root.querySelectorAll('.slot'));
  var shifts = Array.prototype.slice.call(root.querySelectorAll('.shifts button'));
  var markers = Array.prototype.slice.call(root.querySelectorAll('.marker'));
  var face = root.querySelector('.answer-face');
  var times = root.querySelector('.answer-times');
  var at = [null, null, null]; // the slot each marker sits on

  function free(i) { return slots[i].getAttribute('aria-pressed') === 'true'; }

  function shared() {
    var both = MARCUS.filter(free);
    both.sort(function (a, b) { return (b > 13) - (a > 13) || a % 7 - b % 7; }); // evenings first
    return both.slice(0, 3).sort(function (a, b) { return a % 7 - b % 7 || a - b; });
  }

  function place() {
    var box = root.getBoundingClientRect();
    markers.forEach(function (m, k) {
      var r = (at[k] === null ? face : slots[at[k]]).getBoundingClientRect();
      m.style.transform = 'translate(' + (r.left - box.left + r.width / 2) + 'px,' + (r.top - box.top + r.height / 2) + 'px)';
      m.classList.toggle('on', at[k] !== null);
    });
  }

  function sentence(list) {
    if (!slots.some(function (s, i) { return free(i); })) return 'Tap the times you’re usually free.';
    if (!list.length) return 'No shared times yet. Add another time you’re usually free.';
    var part = Math.floor(list[0] / 7);
    var same = list.length > 1 && list.every(function (i) { return Math.floor(i / 7) === part; });
    var names = list.map(function (i) { return same || list.length === 1 ? DAYS[i % 7] + (same ? '' : ' ' + PARTS[part]) : DAYS[i % 7].slice(0, 3) + ' ' + PARTS[Math.floor(i / 7)]; });
    var last = names.pop();
    return 'You’re both free ' + (names.length ? names.join(', ') + ' and ' : '') + last + (same ? ' ' + PARTS[part] + 's' : '') + '.';
  }

  function update() {
    var list = shared();
    // A marker stays where it is if its time is still shared; only the others move.
    at = at.map(function (i) { return list.indexOf(i) > -1 ? i : null; });
    list.forEach(function (i) { if (at.indexOf(i) === -1) at[at.indexOf(null)] = i; });
    slots.forEach(function (s, i) {
      var both = list.indexOf(i) > -1;
      s.classList.toggle('both', both);
      s.setAttribute('aria-label', DAYS[i % 7] + ' ' + PARTS[Math.floor(i / 7)] + (both ? ', you’re both free' : ''));
    });
    var text = sentence(list);
    if (times.textContent !== text) times.textContent = text;
    var now = slots.map(function (s, i) { return free(i) ? i : -1; }).filter(function (i) { return i > -1; }).join();
    shifts.forEach(function (b) { b.setAttribute('aria-pressed', SHIFTS[b.dataset.shift].join() === now && now !== '' ? 'true' : 'false'); });
    place();
  }

  slots.forEach(function (s, i) {
    s.tabIndex = i ? -1 : 0;
    s.addEventListener('click', function () { s.setAttribute('aria-pressed', free(i) ? 'false' : 'true'); update(); });
    s.addEventListener('focus', function () { slots.forEach(function (o) { o.tabIndex = o === s ? 0 : -1; }); });
    s.addEventListener('keydown', function (e) {
      var to = { ArrowRight: i % 7 < 6 ? i + 1 : i, ArrowLeft: i % 7 ? i - 1 : i, ArrowDown: i + 7, ArrowUp: i - 7 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      if (slots[to]) slots[to].focus();
    });
  });
  shifts.forEach(function (b) {
    b.addEventListener('click', function () {
      slots.forEach(function (s, i) { s.setAttribute('aria-pressed', SHIFTS[b.dataset.shift].indexOf(i) > -1 ? 'true' : 'false'); });
      update();
    });
  });

  function settle() { root.classList.add('still'); place(); root.offsetWidth; root.classList.remove('still'); }
  root.classList.add('still');
  update();
  settle();
  if (window.ResizeObserver) new ResizeObserver(settle).observe(root);
  else window.addEventListener('resize', settle);
})();
