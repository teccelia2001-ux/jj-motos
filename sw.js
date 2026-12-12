/* Service worker da JJ Motos: deixa o site instalável e abrindo sem sinal.
   - páginas, app.js e estilo.css: REDE PRIMEIRO (correção publicada chega no
     próximo acesso com internet); sem sinal, usa a cópia guardada.
   - logo e ícones: CACHE PRIMEIRO.
   Os dados NÃO passam por aqui: vão direto da página para o Supabase. */
var VERSAO = "jjmotos-v10";
var ESSENCIAIS = ["./", "./index.html", "./app.js", "./estilo.css", "./manifest.webmanifest",
  "./logo-jj-motos.webp", "./logo-jj-motos-960.webp", "./icones/icone-192.png", "./icones/icone-512.png",
  "./icones/icone-512-mascara.png", "./icones/icone-apple-180.png", "./icones/favicon-64.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) {
    return Promise.all(ESSENCIAIS.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (n) {
    return Promise.all(n.map(function (k) { return k === VERSAO ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var codigo = req.mode === "navigate" || /\.(html|js|css)$/.test(url.pathname) || url.pathname.endsWith("/");
  if (codigo) {
    // no-cache: confere com o servidor, para não pegar a cópia velha do navegador
    e.respondWith(fetch(req.mode === "navigate" ? req.url : req, { cache: "no-cache" }).then(function (r) {
      if (r && r.ok) { var c = r.clone(); caches.open(VERSAO).then(function (k) { k.put(req.mode === "navigate" ? "./index.html" : req, c); }); }
      return r;
    }).catch(function () {
      return caches.match(req.mode === "navigate" ? "./index.html" : req).then(function (r) {
        return r || new Response("<meta charset=utf-8><p style=\"font:16px system-ui;padding:24px\">Sem internet e sem cópia guardada. Abra uma vez com sinal.", { headers: { "Content-Type": "text/html; charset=utf-8" } });
      });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (g) {
    return g || fetch(req).then(function (r) { if (r && r.ok) { var c = r.clone(); caches.open(VERSAO).then(function (k) { k.put(req, c); }); } return r; });
  }));
});
