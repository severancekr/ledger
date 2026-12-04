// 홈 화면 앱(PWA)용 서비스 워커: 화면 파일(index.html 등)만 저장하고, 데이터(API)는 서버에서 가져옵니다.
// 인터넷이 느리거나 끊겨도 앱 화면이 바로 열리도록: 네트워크를 최대 1.8초만 기다리고, 넘으면 저장해 둔 화면을 먼저 보여 줍니다.
// (뒤에서는 계속 새 파일을 받아 저장하므로, 다음에 열 때는 새 버전입니다.)
var CACHE = 'gapja-ledger-v4';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
var WAIT = 1800;
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () { }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // API(POST/다른 도메인)는 건드리지 않음
  var net = fetch(req).then(function (res) {
    if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
    return res;
  });
  var fallback = function () { return caches.match(req).then(function (m) { return m || caches.match('index.html'); }); };
  var timed = new Promise(function (resolve) {
    var t = setTimeout(function () { fallback().then(function (m) { if (m) resolve(m); }); }, WAIT);   // 저장본이 없으면 그냥 네트워크를 기다림
    net.then(function (r) { clearTimeout(t); resolve(r); }, function () { clearTimeout(t); fallback().then(function (m) { resolve(m || Response.error()); }); });
  });
  e.respondWith(timed);
});
