/* sw.js — 离线缓存（仅 http/https 下注册；file:// 直接打开不受影响） */
const CACHE = "jz-study-v3";
const ASSETS = [
  "./", "./index.html", "./a.html", "./b.html", "./app.css", "./manifest.webmanifest",
  "./js/util.js", "./js/md.js", "./js/state.js", "./js/views_learn.js", "./js/views_quiz.js", "./js/views_me.js", "./js/app.js",
  "./data/cloud.js", "./data/index.js", "./data/kp_ch1.js", "./data/kp_ch2.js", "./data/kp_ch3.js", "./data/kp_ch4.js",
  "./data/kp_ch5.js", "./data/kp_ch6.js", "./data/kp_ch7.js", "./data/kp_ch8.js", "./data/questions.js",
  "./assets/cw/chp2_p28.jpg", "./assets/cw/chp2_p63.jpg", "./assets/cw/chp2_p88.jpg",
  "./assets/cw/chp2_p116.jpg", "./assets/cw/chp2_p129.jpg", "./assets/cw/chp2_p138.jpg",
  "./assets/cw/chp2_p143.jpg", "./assets/cw/chp2_p151.jpg", "./assets/cw/chp2_p178.jpg",
  "./assets/cw/chp3_p96.jpg", "./assets/cw/chp3_p134.jpg",
  "./assets/icon-192.png", "./assets/icon-512.png", "./assets/icon.svg"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((resp) => {
        if (resp && resp.ok && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return resp;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
