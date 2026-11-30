/* REPLATO — impacto y estadísticas */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon } = R;

  R.views.impact = function () {
    const s = R.impactStats();
    const mine = R.myImpact();
    const series = R.weeklySeries(
      state.orders.filter((o) => o.status === "picked"),
      (o) => o.kg
    );
    const cats = R.categorySeries();
    const maxCat = Math.max.apply(null, cats.map((c) => c.value).concat([1]));

    const ranking = state.businesses
      .map((b) => ({ b: b, st: R.businessStats(b.id) }))
      .filter((x) => x.st.offers.length > 0)
      .sort((a, b) => b.st.index - a.st.index)
      .slice(0, 6);

    const level = mine.kg >= 20 ? "Guardián del plato" : mine.kg >= 8 ? "Rescatista" : mine.kg > 0 ? "Aprendiz verde" : "Primer paso";

    const html =
      '<div class="container">' +
      '<div class="impact-hero reveal">' +
      '<span class="eyebrow">Impacto y estadísticas</span>' +
      "<h1>Cada kilo rescatado <span style=\"color:var(--lime)\">cuenta una historia</span>.</h1>" +
      "<p>Estas cifras se actualizan con cada pedido completado y cada donación entregada. No son promesas: son alimentos que no terminaron en la basura.</p>" +
      '<div class="impact-actions">' +
      '<button class="btn btn-lime" data-action="download-impact">' + icon("chart") + "Descargar reporte CSV</button>" +
      '<a class="btn btn-outline-light" href="#/donaciones">' + icon("heart") + "Ver donaciones</a></div>" +
      '<div class="impact-hero-grid">' +
      '<div class="impact-big">' + R.statCounter(s.kg, "int", "kg") + "<span>alimentos rescatados</span></div>" +
      '<div class="impact-big">' + R.statCounter(s.meals, "int", "") + "<span>platos equivalentes</span></div>" +
      '<div class="impact-big">' + R.statCounter(s.co2, "int", "kg") + "<span>de CO₂ evitado</span></div>" +
      '<div class="impact-big">' + R.statCounter(s.money, "money", "") + "<span>recuperados por negocios</span></div>" +
      "</div></div>" +

      '<div class="impact-grid">' +
      '<div class="card reveal"><div class="card-head"><div><h2>Alimentos rescatados</h2><p>Últimos 7 días · total ' + R.sum(series, (x) => x.value) + " kg</p></div><span class=\"pill soft\">Semanal</span></div>" +
      R.barChart(series, " kg") +
      '<div class="legend"><span class="legend-item"><span class="legend-dot" style="background:var(--green-500)"></span>kg de comida que no se desperdició</span><span class="legend-item"><span class="legend-dot" style="background:var(--amber)"></span>' + s.orders + " pedidos completados en total</span></div>" +
      '<p style="font-size:10.5px;color:var(--ink-mute);margin-top:14px;line-height:1.5">Incluye pedidos de clientes y donaciones entregadas a organizaciones comunitarias.</p></div>' +

      '<div class="card reveal reveal-d1"><div class="card-head"><div><h2>Rescate por categoría</h2><p>Cómo se reparte el impacto</p></div></div>' +
      '<div class="bar-list">' +
      (cats.length
        ? cats
            .map(
              (c) =>
                '<div class="bar-item"><div class="bar-top"><span>' + h(c.label) + "</span><span>" + c.value + " kg</span></div>" +
                '<div class="bar-track"><i style="--w:' + Math.max(5, (c.value / maxCat) * 100) + '%"></i></div></div>'
            )
            .join("")
        : '<p style="font-size:12px;color:var(--ink-mute)">Aún no hay datos por categoría.</p>') +
      "</div>" +
      '<div style="margin-top:18px;padding-top:14px;border-top:1px dashed var(--line)">' +
      '<div class="panel-stat-row"><span>Donaciones entregadas</span><strong>' + s.donations + "</strong></div>" +
      '<div class="panel-stat-row"><span>Kg donados a fundaciones</span><strong>' + s.donationKg + " kg</strong></div>" +
      '<div class="panel-stat-row"><span>Dinero ahorrado por clientes</span><strong>' + money(s.saved) + "</strong></div>" +
      "</div></div></div>" +

      '<div class="impact-grid" style="margin-top:20px">' +
      '<div class="card reveal"><div class="card-head"><div><h2>Ranking de rescate</h2><p>Negocios que más aprovechan lo que publican</p></div><span class="pill soft">Top 6</span></div>' +
      '<div class="ranking">' +
      ranking
        .map(
          (x, i) =>
            '<div class="rank-row"><span class="rank-pos">' + (i + 1) + '</span><span class="rank-avatar grad-' + x.b.gradient + '">' + h(x.b.emoji) + "</span>" +
            '<span class="rank-name"><strong>' + h(x.b.name) + "</strong><span>" + h(x.b.category) + " · " + x.st.count + " pedidos</span></span>" +
            '<span class="rank-val">' + x.st.index + "%</span></div>"
        )
        .join("") +
      "</div>" +
      '<p style="font-size:10.5px;color:var(--ink-mute);margin-top:12px">Índice calculado sobre las publicaciones activas de cada negocio.</p></div>' +

      '<div style="display:grid;gap:16px">' +
      '<div class="personal-impact reveal reveal-d1"><h3>🌱 Tu impacto</h3><p>Hola, ' + h(state.profile.name) + ". Nivel: <strong>" + level + "</strong>.</p>" +
      '<div class="personal-stats"><div><strong>' + mine.kg + '</strong><span>kg rescatados</span></div><div><strong>' + mine.orders + '</strong><span>pedidos</span></div><div><strong>' + money(mine.saved) + "</strong><span>ahorrados</span></div></div></div>" +
      '<div class="card reveal reveal-d2"><div class="card-head"><div><h2>Cómo medimos</h2><p>Transparencia en cada cifra</p></div></div>' +
      '<div class="how-list"><div class="how-item">Cada paquete tiene un peso estimado en kilogramos definido por el negocio.</div>' +
      "<div class=\"how-item\">El impacto solo suma cuando el pedido se marca como recogido o la donación se entrega.</div>" +
      "<div class=\"how-item\">Convertimos kilogramos a platos (×2,4) y a CO₂ evitado (×2,5) con referencias de la FAO y el PNUMA.</div></div>" +
      '<div style="margin-top:16px"><a class="btn btn-primary btn-block" href="#/mercado">Sigue rescatando ' + icon("arrow") + "</a></div></div>" +
      "</div></div>" +

      '<p style="font-size:10.5px;color:var(--ink-mute);text-align:center;margin-top:28px;max-width:640px;margin-inline:auto;line-height:1.6">Los valores de CO₂ y platos son estimaciones de comunicación. Esta es una demo académica con datos de ejemplo; no representa una medición oficial.</p>' +
      "</div>";

    document.getElementById("app").innerHTML = html;
  };

  R.actions["download-impact"] = function () {
    const s = R.impactStats();
    const series = R.weeklySeries(
      state.orders.filter((o) => o.status === "picked"),
      (o) => o.kg
    );
    const cats = R.categorySeries();
    const ranking = state.businesses
      .map((b) => ({ b: b, st: R.businessStats(b.id) }))
      .filter((x) => x.st.offers.length > 0)
      .sort((a, b) => b.st.index - a.st.index);

    const cell = function (value) {
      return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';
    };
    const rows = [
      ["Reporte de impacto REPLATO"],
      ["Generado", new Date().toLocaleString("es-CO")],
      [],
      ["Métrica", "Valor"],
      ["Alimentos rescatados (kg)", s.kg],
      ["Platos equivalentes", s.meals],
      ["CO₂ evitado (kg)", s.co2],
      ["Dinero recuperado por negocios (COP)", s.money],
      ["Ahorro para clientes (COP)", s.saved],
      ["Pedidos completados", s.orders],
      ["Negocios aliados", s.businesses],
      ["Donaciones entregadas", s.donations],
      ["Kg donados a organizaciones", s.donationKg],
      [],
      ["Últimos 7 días", "Kg rescatados"],
    ].concat(series.map((d) => [d.key, d.value])).concat([
      [],
      ["Categoría", "Kg rescatados"],
    ]).concat(cats.map((c) => [c.label, c.value])).concat([
      [],
      ["Negocio", "Índice de rescate (%)", "Pedidos completados", "Kg rescatados"],
    ]).concat(
      ranking.map((x) => [x.b.name, x.st.index, x.st.count, x.st.kg])
    );

    const csv = "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "REPLATO-reporte-impacto-" + R.isoDate(new Date()) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    R.toast("Reporte generado", "Descargamos un CSV con tus métricas de impacto.", "📊");
  };
})();
