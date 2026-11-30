/* REPLATO — vista de inicio */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon, impactStats } = R;

  R.views.home = function () {
    const s = impactStats();
    const featured = state.offers.filter((o) => o.active && o.remaining > 0).slice(0, 3);
    const brands = state.businesses.concat(state.businesses);
    const bizCount = state.businesses.length;

    const marquee =
      '<div class="marquee" aria-hidden="true"><div class="marquee-track">' +
      brands
        .map(
          (b) =>
            '<span class="marquee-item"><span class="emoji">' + h(b.emoji) + "</span>" + h(b.name) +
            ' <span class="sep">✦</span></span>'
        )
        .join("") +
      "</div></div>";

    const featuredCards = featured
      .map((o, i) => {
        const card = R.offerCard(o).replace("<article ", '<article style="animation-delay:' + i * 60 + 'ms" ');
        return card;
      })
      .join("");

    const modules = [
      {
        ico: "store",
        title: "Mercado de oportunidades",
        text: "Los negocios publican alimentos disponibles, cantidades, precios y horarios de recogida en un solo lugar.",
        tags: ["Filtros por categoría", "Paquetes sorpresa", "Cupos en tiempo real"],
      },
      {
        ico: "bag",
        title: "Reservas y pedidos",
        text: "Los clientes consultan ofertas, reservan paquetes y reciben confirmación inmediata con todos los detalles.",
        tags: ["Pago digital", "Confirmación al instante", "Historial de pedidos"],
      },
      {
        ico: "qr",
        title: "Recogida inteligente",
        text: "Cada pedido genera un código QR único para verificar la entrega, evitar confusiones y agilizar la fila.",
        tags: ["QR por pedido", "Validación en tienda", "Código de respaldo"],
      },
      {
        ico: "chart",
        title: "Impacto y estadísticas",
        text: "Alimentos recuperados, pedidos completados, dinero recuperado y desperdicio evitado, medidos en tiempo real.",
        tags: ["Índice de rescate", "Reportes mensuales", "CO₂ evitado"],
      },
    ];

    const steps = [
      { n: "01", t: "Publica el excedente", d: "Elige los productos, la cantidad, un precio con descuento y la hora de recogida. Toma menos de dos minutos.", tag: "2 minutos" },
      { n: "02", t: "Reserva y paga", d: "El cliente encuentra el paquete, reserva y paga desde la plataforma con el método que prefiera.", tag: "Nequi · Daviplata · Tarjeta" },
      { n: "03", t: "Recoge con QR", d: "Cada pedido genera un código único que el negocio escanea al entregar. Sin filas, sin confusiones.", tag: "Validación segura" },
      { n: "04", t: "Mide el impacto", d: "El negocio ve cuánto alimento recuperó, cuánto dinero rescató y cuánto desperdicio evitó.", tag: "Índice de rescate" },
    ];

    const innovation = [
      {
        ico: "✨",
        title: "Paquetes sorpresa",
        text: "Cajas con productos variados a precio reducido. El cliente descubre qué le tocó y el negocio vende más rápido lo que queda en vitrina.",
        note: "Más rotación",
      },
      {
        ico: "📊",
        title: "Índice de rescate",
        text: "Cada negocio obtiene una métrica clara de cuánto de lo que publica logra aprovecharse en lugar de terminar en la basura.",
        note: "Datos que motivan",
      },
      {
        ico: "🔔",
        title: "Alerta de oportunidad",
        text: "Cuando un negocio favorito publica un nuevo paquete, los usuarios reciben una notificación y pueden reservar antes de que se agote.",
        note: "Notificaciones",
      },
    ];

    const criteria = [
      { label: "Innovación", val: 90, note: "Alto" },
      { label: "Impacto social", val: 96, note: "Muy alto" },
      { label: "Modelo de negocio", val: 86, note: "Claro" },
      { label: "Diseño visual", val: 94, note: "Muy atractivo" },
      { label: "Dificultad técnica", val: 72, note: "Moderada" },
      { label: "Posibilidad de crecimiento", val: 92, note: "Alta" },
    ];

    const html =
      '<section class="hero">' +
      '<div class="container">' +
      '<div class="hero-grid">' +
      '<div class="hero-copy">' +
      '<span class="hero-badge"><span>Nueva apuesta</span> Tecnología + impacto social + negocio</span>' +
      "<h1>La tecnología que convierte los alimentos que <span class=\"mark\">sobran</span> en <span class=\"mark-amber\">oportunidades</span>.</h1>" +
      '<p class="hero-lead">REPLATO conecta panaderías, restaurantes, cafés y supermercados con personas y organizaciones que pueden aprovechar sus excedentes. Menos desperdicio, más ingresos y comida accesible.</p>' +
      '<div class="hero-ctas">' +
      '<a class="btn btn-primary btn-lg" href="#/mercado">Explorar el mercado ' + icon("arrow") + "</a>" +
      '<a class="btn btn-ghost btn-lg" href="#/panel">Soy un negocio</a>' +
      "</div>" +
      '<div class="hero-proof"><div class="avatar-stack" aria-hidden="true"><span>🥐</span><span>☕</span><span>🥗</span><span>🍰</span><span>＋</span></div>' +
      "<p><strong>" + bizCount + " negocios ya hacen parte</strong>de la red REPLATO en Bogotá</p></div>" +
      "</div>" +

      '<div class="hero-art" aria-hidden="true">' +
      '<div class="art-glow"></div>' +
      '<div class="impact-pill"><span class="pulse"></span><span><b>' + s.kg + " kg</b> rescatados</span></div>" +
      '<div class="float-card pack-card">' +
      '<div class="pack-media"><span class="pack-flag">Paquete sorpresa</span><span class="pack-off">-63%</span>🥐</div>' +
      '<div class="pack-body"><div class="pack-biz">Panadería El Trigal <span class="dot"></span> 4.8 ★</div>' +
      "<h3>Lo mejor del horneado del día</h3>" +
      '<div class="pack-price"><strong>$5.900</strong><s>$15.000</s></div>' +
      '<div class="pack-progress"><i></i></div><div class="pack-foot"><span>Quedan 4 de 15</span><span>Hoy · 7–9 p. m.</span></div></div></div>' +
      '<div class="float-card qr-card"><div class="qr-card-head">Recogida lista</div>' +
      '<div class="qr-wrap">' + R.qrSvg("REPLATO|RPL-5821|El Trigal") + "</div>" +
      "<p><strong>Muestra tu QR</strong> y recibe tu pedido sin filas.</p></div>" +
      '<div class="alert-chip"><span class="emoji">🔔</span> Nuevo paquete cerca de ti</div>' +
      "</div>" +

      "</div>" +
      '<div class="stats-strip reveal">' +
      '<div class="stat-strip-item">' + R.statCounter(s.kg, "int", "kg") + "<span>alimentos rescatados</span></div>" +
      '<div class="stat-strip-item">' + R.statCounter(s.orders, "int", "") + "<span>pedidos completados</span></div>" +
      '<div class="stat-strip-item">' + R.statCounter(s.businesses, "int", "") + "<span>negocios aliados</span></div>" +
      '<div class="stat-strip-item">' + R.statCounter(s.co2, "int", "kg") + "<span>de CO₂ evitado</span></div>" +
      "</div></div></section>" +

      marquee +

      '<section class="section tight" id="oportunidades"><div class="container">' +
      '<div class="section-head reveal"><span class="eyebrow">Oportunidades de hoy</span><h2>Lo que no se vendió, <em>sí se aprovecha</em>.</h2>' +
      "<p>Estos son algunos de los paquetes disponibles ahora mismo. Cada reserva evita que comida en buen estado termine en la basura.</p></div>" +
      '<div class="offers-grid">' + (featuredCards || '<div class="empty-state"><div class="big">🍽️</div><h3>No hay paquetes disponibles</h3><p>Vuelve más tarde o revisa el mercado completo.</p></div>') + "</div>" +
      '<div style="text-align:center;margin-top:28px" class="reveal"><a class="btn btn-ghost" href="#/mercado">Ver todos los paquetes ' + icon("arrow") + "</a></div>" +
      "</div></section>" +

      '<section class="section" id="problema"><div class="container split">' +
      '<div class="problem-text reveal"><span class="eyebrow">El problema</span>' +
      "<h2 class=\"section-head\" style=\"margin:14px 0 16px\">El alimento existe. Lo que falta es <em>conexión</em>.</h2>" +
      "<p>Todos los días, panaderías, restaurantes, cafeterías y supermercados terminan la jornada con productos que no lograron vender. Muchos siguen en buenas condiciones, pero no encuentran a quién llegar.</p>" +
      "<p>Al mismo tiempo, miles de personas buscan comida de calidad a precios más económicos y organizaciones comunitarias necesitan donaciones para seguir atendiendo a sus comunidades.</p>" +
      '<p><strong>REPLATO cierra esa brecha con tecnología simple, trazable y útil para todos.</strong></p>' +
      '<div class="problem-note"><span class="emoji">🌍</span><span>Según la FAO, cerca de un tercio de los alimentos producidos en el mundo se pierde o se desperdicia. El PNUMA estima que en 2021 se desperdiciaron 931 millones de toneladas de comida.</span></div>' +
      "</div>" +
      '<div class="problem-cards reveal reveal-d1">' +
      '<div class="problem-card"><span class="num">01</span><div><h4>Se produce de más</h4><p>Cada día se hornea, cocina y exhibe pensando en vender todo. La demanda real nunca es exacta.</p><span class="tag">Excedente diario</span></div></div>' +
      '<div class="problem-card"><span class="num">02</span><div><h4>No hay conexión</h4><p>El producto existe y el cliente también, pero no hay un canal simple, cercano y confiable entre ambos.</p><span class="tag">Oportunidad perdida</span></div></div>' +
      '<div class="problem-card"><span class="num">03</span><div><h4>Todos pierden</h4><p>El negocio pierde dinero, el cliente paga más y el planeta recibe residuos que podían aprovecharse.</p><span class="tag">Impacto negativo</span></div></div>' +
      "</div></div></section>" +

      '<section class="section" style="background:var(--cream-2)"><div class="container">' +
      '<div class="section-head reveal"><span class="eyebrow">Cómo funciona</span><h2>Cuatro pasos. <em>Cero desperdicio.</em></h2>' +
      "<p>Un flujo pensado para que publicar sea fácil, reservar sea rápido y entregar sea seguro.</p></div>" +
      '<div class="steps">' +
      steps
        .map(
          (st, i) =>
            '<div class="step reveal reveal-d' + (i % 3) + '"><div class="step-num">' + st.n + "</div><h4>" + st.t + "</h4><p>" + st.d + '</p><span class="step-tag">' + st.tag + "</span></div>"
        )
        .join("") +
      "</div></div></section>" +

      '<section class="section"><div class="container">' +
      '<div class="section-head reveal"><span class="eyebrow">Los módulos</span><h2>Todo lo que REPLATO <em>pone a funcionar</em>.</h2>' +
      "<p>Cuatro módulos conectados entre sí: publicar, reservar, entregar y medir. Nada más, nada menos.</p></div>" +
      '<div class="modules-grid">' +
      modules
        .map(
          (m, i) =>
            '<article class="module-card reveal reveal-d' + (i % 3) + '"><div class="module-ico">' + icon(m.ico) + "</div><h3>" + m.title + "</h3><p>" + m.text + '</p><div class="module-tags">' +
            m.tags.map((t) => '<span class="tag-pill">' + t + "</span>").join("") +
            "</div></article>"
        )
        .join("") +
      "</div></div></section>" +

      '<section class="innovation"><div class="container">' +
      '<div class="section-head reveal"><span class="eyebrow">Lo que nos hace diferentes</span><h2>No es solo vender lo que sobra. Es <em>medir lo que se salva</em>.</h2>' +
      "<p>Tres características convierten a REPLATO en una plataforma de impacto, no en un simple clasificado de comida.</p></div>" +
      '<div class="innov-grid">' +
      innovation
        .map(
          (it, i) =>
            '<article class="innov-card reveal reveal-d' + (i % 3) + '"><div class="innov-ico">' + it.ico + "</div><h3>" + it.title + "</h3><p>" + it.text + '</p><span class="mini-note">' + icon("sparkles") + it.note + "</span></article>"
        )
        .join("") +
      "</div>" +
      '<div class="innovation-donation reveal"><p><strong>Sección especial para organizaciones comunitarias.</strong> Bancos de alimentos, comedores y fundaciones pueden solicitar donaciones de productos aptos, con controles de conservación y trazabilidad de cada entrega.</p><a class="btn btn-lime btn-sm" href="#/donaciones">Conocer donaciones ' + icon("arrow") + "</a></div>" +
      "</div></section>" +

      '<section class="section"><div class="container"><div class="impact-band reveal">' +
      "<div><span class=\"eyebrow\" style=\"color:var(--lime)\">Impacto real</span>" +
      "<h2 style=\"margin-top:14px\">Cada paquete es una <em>pequeña victoria</em>.</h2>" +
      "<p>Medimos lo que se rescata para que los negocios vean su impacto y las personas entiendan el valor de elegir diferente.</p>" +
      '<a class="btn btn-lime" href="#/impacto">Ver el impacto completo ' + icon("arrow") + "</a></div>" +
      '<div class="band-metrics">' +
      '<div class="band-metric">' + R.statCounter(s.kg, "int", "kg") + "<span>alimentos rescatados</span></div>" +
      '<div class="band-metric">' + R.statCounter(s.meals, "int", "") + "<span>platos equivalentes</span></div>" +
      '<div class="band-metric">' + R.statCounter(s.co2, "int", "kg") + "<span>de CO₂ evitado</span></div>" +
      '<div class="band-metric">' + R.statCounter(s.money, "money", "") + "<span>recuperados por negocios</span></div>" +
      "</div></div></div></section>" +

      '<section class="section"><div class="container">' +
      '<div class="section-head reveal"><span class="eyebrow">Modelo de negocio</span><h2>Una aplicación bonita <em>y un negocio sostenible</em>.</h2>' +
      "<p>Tres fuentes de ingreso claras, alineadas con el valor que reciben los negocios y las personas.</p></div>" +
      '<div class="biz-grid">' +
      '<article class="biz-card reveal"><div class="biz-kicker">01 · Transacción</div><h3>Comisión por pedido</h3><p>Cobramos un porcentaje pequeño solo cuando hay una venta completada.</p><div class="biz-price">8%<small> por pedido</small></div>' +
      '<ul class="biz-list"><li>Sin costo si no vendes</li><li>Liquidación semanal automática</li><li>Pago digital o en efectivo</li></ul><a class="btn btn-ghost" href="#/planes">Ver comisiones</a></article>' +
      '<article class="biz-card highlight reveal reveal-d1"><div class="biz-kicker">02 · Suscripción</div><h3>Plan Pro para negocios</h3><p>Más publicaciones, alertas a clientes y prioridad en el mercado.</p><div class="biz-price">$49.900<small> / mes</small></div>' +
      '<ul class="biz-list"><li>Comisión reducida al 6%</li><li>Publicaciones ilimitadas</li><li>Alertas y estadísticas avanzadas</li></ul><a class="btn btn-primary" href="#/planes">Ver planes</a></article>' +
      '<article class="biz-card reveal reveal-d2"><div class="biz-kicker">03 · Datos</div><h3>Reportes de impacto</h3><p>Informes descargables para empresas que necesitan demostrar su responsabilidad social.</p><div class="biz-price">$149.900<small> / mes</small></div>' +
      '<ul class="biz-list"><li>Reportes ESG y de sostenibilidad</li><li>Certificado de rescate de alimentos</li><li>Dashboard para varias sedes</li></ul><a class="btn btn-ghost" href="#/planes">Ver plan Impact</a></article>' +
      "</div></div></section>" +

      '<section class="section" style="background:var(--cream-2)"><div class="container pitch-wrap">' +
      '<div class="reveal"><span class="eyebrow">El pitch</span><h2 class="section-head" style="margin:14px 0 16px;max-width:420px">Lo que diría en <em>60 segundos</em>.</h2>' +
      "<p style=\"color:var(--ink-soft);font-size:14.5px;max-width:400px\">Un discurso directo: problema, solución, diferenciación y cierre. Listo para el profesor o para un inversionista.</p>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><button class="btn btn-primary" data-action="open-pitch">Ver guion completo ' + icon("arrow") + '</button><button class="btn btn-ghost" data-action="copy-pitch">' + icon("copy") + "Copiar</button></div></div>" +
      '<div class="pitch-card reveal reveal-d1"><p class="pitch-text">' +
      "“¿Sabías que mientras muchos negocios terminan el día con alimentos que no lograron vender, otras personas buscan opciones para comprar comida a precios más económicos? El problema no es la falta de alimentos, sino la <em>falta de conexión</em>.”" +
      '</p><div class="pitch-foot"><div class="pitch-author"><span class="pitch-avatar">🌱</span><div><strong>Equipo REPLATO</strong><span>45–60 segundos · Tecnología + impacto social</span></div></div><span class="pill soft">Pitch</span></div></div>' +
      "</div></section>" +

      '<section class="section"><div class="container">' +
      '<div class="section-head reveal"><span class="eyebrow">Por qué elegirlo</span><h2>Un proyecto con <em>fondo, forma y futuro</em>.</h2></div>' +
      '<div class="criteria reveal">' +
      criteria
        .map(
          (c) =>
            '<div class="criteria-row"><span>' + c.label + '</span><div class="criteria-bar"><i style="--w:' + c.val + '%"></i></div><strong>' + c.note + "</strong></div>"
        )
        .join("") +
      "</div></div></section>" +

      '<section class="section tight"><div class="container"><div class="final-cta reveal">' +
      '<div><span class="eyebrow" style="color:var(--lime)">Súmate</span><h2 style="margin-top:12px">Lo que sobra para unos, puede ser una <em>oportunidad para otros</em>.</h2>' +
      "<p>Publica tu primer excedente, reserva un paquete o lleva donaciones a una organización. La próxima comida rescatada empieza contigo.</p></div>" +
      '<div class="cta-actions"><a class="btn btn-lime btn-lg" href="#/panel">Publicar excedente</a><a class="btn btn-outline-light btn-lg" href="#/mercado">Ver mercado</a></div>' +
      "</div></div></section>";

    document.getElementById("app").innerHTML = html;
  };
})();
