// "Get the app" links open the App Store. On an Android phone or tablet they
// open Google Play instead. Store badges and store-named buttons never change.
(function () {
  if (!/Android/i.test(navigator.userAgent)) return;
  var play = 'https://play.google.com/store/apps/details?id=com.synapsematches.app&referrer=utm_source%3Dwebsite';
  document.querySelectorAll('a[data-get-app]').forEach(function (a) { a.href = play; });
})();
