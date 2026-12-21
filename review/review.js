// The admin's confirm page for verification review emails (synapse#983).
//
// A review email's button opens this page with the signed link's fields after
// the "#". The page asks the server what the link would do (a read), shows it
// with one button, and only a press of that button sends the decision. So a
// mail scanner or link preview that opens the link decides nothing.
//
// All text is set with textContent, never as HTML.
(function () {
  'use strict';

  // The only servers this page talks to: Synapse's live and dev projects.
  var PROJECTS = ['odpmtcscrhjisxpajpto', 'jfyrnuoiakemidlsttpu'];
  // The fields a signed link may carry; anything else in the address is dropped.
  var FIELDS = ['vid', 'uid', 'action', 'exp', 'sig', 'reason', 'job', 'code'];

  var main = document.querySelector('main');
  var heading = document.getElementById('heading');
  var summary = document.getElementById('summary');
  var button = document.getElementById('confirm');
  var note = document.getElementById('note');
  // synapse#991: the name boxes, for "Approve and fix the name" only.
  var nameFix = document.getElementById('name-fix');
  var nameCurrent = document.getElementById('name-current');
  var nameFirst = document.getElementById('name-first');
  var nameLast = document.getElementById('name-last');

  function show(view) {
    heading.textContent = view.heading;
    summary.textContent = view.summary || '';
    note.textContent = view.note || '';
    if (view.tone) main.setAttribute('data-tone', view.tone);
    else main.removeAttribute('data-tone');
    // The boxes show only while a fix link waits for its button.
    nameFix.hidden = !view.name;
    button.hidden = !view.button;
    if (view.button) {
      button.textContent = view.button;
      button.setAttribute('data-tone', view.buttonTone || 'ok');
      button.disabled = false;
    }
  }

  var params = new URLSearchParams(location.hash.slice(1));
  var project = params.get('p');
  var link = new URLSearchParams();
  FIELDS.forEach(function (name) {
    var value = params.get(name);
    if (value) link.set(name, value);
  });

  // Take the signed link out of the address bar and this tab's history.
  try { history.replaceState(null, '', location.pathname); } catch (e) { /* the page still works */ }

  // A second email link opened in this tab only changes the part after the "#",
  // which would leave the first member's screen showing: load the page afresh.
  window.addEventListener('hashchange', function () { location.reload(); });

  if (PROJECTS.indexOf(project) === -1 || !link.get('sig') || !link.get('vid')) {
    show({
      heading: 'Open this page from a review email',
      summary: 'This page finishes an Approve or Reject from a Synapse review email. Tap a button in the email to use it.',
    });
    return;
  }

  var endpoint = 'https://' + project + '.supabase.co/functions/v1/admin-verify-action';

  // Posts the link's fields (plus the page's own) as a form; resolves with the server's JSON.
  function post(extra) {
    var body = new URLSearchParams(link);
    body.set('format', 'json');
    Object.keys(extra).forEach(function (k) { body.set(k, extra[k]); });
    return fetch(endpoint, {
      method: 'POST',
      // X-Synapse-Review makes the browser ask the server before it posts (a
      // preflight). The function from before synapse#983 decided on any signed
      // POST and answers no preflight, so this page can never reach it.
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Synapse-Review': '1' },
      body: body.toString(),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    }).then(function (res) { return res.json(); });
  }

  // A result or refusal from the server: { title, message, tone }.
  function showResult(page) {
    show({
      heading: page.title || 'Something went wrong',
      summary: page.message || '',
      tone: page.tone === 'ok' || page.tone === 'bad' ? page.tone : null,
    });
  }

  var ready = null;

  function showReady() {
    var expires = new Date(ready.expires);
    show({
      heading: ready.heading,
      summary: ready.summary,
      button: ready.button,
      buttonTone: ready.tone,
      name: !!ready.name,
      note: 'Nothing happens until you tap the button.' +
        (isNaN(expires) ? '' : ' Link expires ' + expires.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + '.'),
    });
  }

  button.addEventListener('click', function () {
    if (!ready || button.disabled) return;
    var extra = {};
    if (ready.name) {
      extra.first = nameFirst.value.trim();
      extra.last = nameLast.value.trim();
      if (!extra.first || !extra.last) {
        note.textContent = 'Fill in both names first.';
        (extra.first ? nameLast : nameFirst).focus();
        return;
      }
    }
    button.disabled = true;
    button.textContent = 'Working…';
    post(extra).then(showResult, function () {
      // The decision may or may not have gone through. Trying again is safe:
      // a verification that was decided answers "Already Reviewed".
      showReady();
      note.textContent = "Couldn't reach the server. Check your connection and tap the button again.";
    });
  });

  post({ preview: '1' }).then(function (page) {
    if (page && page.ready === true) {
      ready = page;
      if (ready.name) {
        nameCurrent.textContent = ready.name.current || '(none)';
        nameFirst.value = ready.name.first || '';
        nameLast.value = ready.name.last || '';
      }
      showReady();
    } else {
      showResult(page || {});
    }
  }, function () {
    show({
      heading: "Couldn't reach the server",
      summary: 'Check your connection, then open the link from the email again. Nothing was decided.',
    });
  });
})();
