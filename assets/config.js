/* REPLATO — configuración del cliente.
   - En el servidor PHP (puerto 8124 o carpeta /replato/), usa la API real.
   - En el servidor estático de la demo, cae al adaptador localStorage.
   Puedes forzar otro backend definiendo window.REPLATO_CONFIG antes de api.js. */
(function () {
  "use strict";
  var script = document.currentScript;
  var root = script ? new URL("../", script.src).href : location.href.replace(/[^/]*$/, "");
  var phpMode = location.port === "8124" || /\/replato\//.test(location.pathname);

  window.REPLATO_CONFIG = {
    apiBase: phpMode ? root + "api" : "",
    latency: 160,
    strictApi: false,
  };
})();
