/* REPLATO — planes, comisiones y calculadora */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon } = R;

  const PLANS = [
    {
      id: "basic",
      name: "Básico",
      monthly: 0,
      annual: 0,
      rate: 0.1,
      desc: "Para probar REPLATO y empezar a rescatar sin costo fijo.",
      features: ["Hasta 3 publicaciones activas", "Comisión del 10% por pedido", "Códigos QR ilimitados", "Estadísticas básicas de impacto"],
      cta: "Empezar gratis",
      featured: false,
    },
    {
      id: "pro",
      name: "Pro",
      monthly: 49900,
      annual: 39900,
      rate: 0.06,
      desc: "Para negocios que publican todos los días y quieren crecer.",
      features: ["Publicaciones ilimitadas", "Comisión reducida al 6%", "Alertas de oportunidad a clientes", "Índice de rescate y reportes mensuales", "Prioridad en el mercado"],
      cta: "Probar Pro",
      featured: true,
    },
    {
      id: "impact",
      name: "Impact",
      monthly: 149900,
      annual: 119900,
      rate: 0.04,
      desc: "Para cadenas y empresas que necesitan demostrar su impacto.",
      features: ["Todo lo del plan Pro", "Comisión del 4% por pedido", "Reportes ESG descargables", "Certificado de rescate de alimentos", "Dashboard multi-sede", "Acompañamiento de sostenibilidad"],
      cta: "Hablar con ventas",
      featured: false,
    },
  ];

  R.views.plans = function () {
    const annual = !!state.ui.annual;

    const cards = PLANS.map(function (p) {
      const price = annual ? p.annual : p.monthly;
      const priceHTML = p.monthly === 0
        ? '<div class="plan-price">Gratis</div>'
        : '<div class="plan-price">' + money(price) + "<small> / mes</small></div>" +
          (annual ? '<div style="font-size:10.5px;color:' + (p.featured ? "rgba(251,246,236,.6)" : "var(--ink-mute)") + ';margin-top:4px">Facturado anual · ahorras 20%</div>' : "");
      return (
        '<article class="plan ' + (p.featured ? "featured" : "") + ' reveal ' + (p.featured ? "" : "reveal-d1") + '">' +
        (p.featured ? '<span class="plan-tag">Más popular</span>' : "") +
        '<div class="plan-name">' + p.name + "</div>" + priceHTML +
        '<p class="plan-desc">' + p.desc + "</p>" +
        '<ul class="biz-list">' + p.features.map((f) => "<li>" + f + "</li>").join("") + "</ul>" +
        '<button class="btn ' + (p.featured ? "btn-lime" : "btn-ghost") + '" data-action="plan" data-plan="' + p.name + '">' + p.cta + "</button>" +
        '<p class="plan-foot-note" style="' + (p.featured ? "color:rgba(251,246,236,.55)" : "") + '">Comisión del ' + Math.round(p.rate * 100) + "% por pedido completado.</p>" +
        "</article>"
      );
    }).join("");

    const faqs = [
      ["¿Cómo gana dinero REPLATO?", "Con una comisión pequeña por cada pedido completado, planes de suscripción para negocios y reportes avanzados de impacto para empresas. No cobramos por publicar ni por registrarse."],
      ["¿La comisión se cobra aunque no venda?", "No. La comisión solo se descuenta cuando un pedido se completa. Si nadie reserva, el negocio no paga nada."],
      ["¿Quién define el precio y el horario?", "El negocio. REPLATO sugiere descuentos entre el 40% y el 70% para que el paquete sea atractivo, y recomienda una ventana de recogida de 1 a 2 horas."],
      ["¿Cómo se garantiza que la comida esté en buen estado?", "El negocio declara que el producto es apto, se publica con una ventana corta de recogida y cada pedido se valida con QR. En donaciones exigimos tres controles: cadena de frío, empaque sellado y fecha vigente."],
      ["¿Cómo recibo el dinero de mis ventas?", "Los pagos digitales se procesan con Nequi, Daviplata o tarjeta. REPLATO liquida al negocio cada semana, descontando la comisión del plan. También se puede pagar en efectivo al recoger."],
      ["¿Puedo usar REPLATO si tengo varias sedes?", "Sí. El plan Impact incluye un dashboard multi-sede, reportes consolidados y certificados de rescate para cada punto de venta."],
      ["¿Esto es una app real o un proyecto académico?", "Es una demo funcional creada para presentar la propuesta: todo lo que ves funciona en el navegador y los datos se guardan localmente. La visión es construir la versión móvil y conectar pasarelas de pago reales."],
    ];

    const html =
      '<div class="container">' +
      '<div class="page-head"><div class="page-head-row"><div>' +
      '<span class="eyebrow">Planes y comisiones</span>' +
      "<h1>Un modelo justo: <span style=\"background:linear-gradient(transparent 63%,var(--lime) 63%)\">tú vendes, nosotros cobramos</span>.</h1>" +
      "<p>Sin cuota de entrada. Elige el plan según tu volumen y empieza a recuperar dinero de lo que hoy se pierde.</p>" +
      '</div><a class="btn btn-ghost" href="#/panel">' + icon("store") + "Ir a mi panel</a></div></div>" +

      '<div class="billing-toggle" role="group" aria-label="Periodicidad de pago">' +
      '<button class="' + (!annual ? "active" : "") + '" data-action="billing" data-annual="false">Mensual</button>' +
      '<button class="' + (annual ? "active" : "") + '" data-action="billing" data-annual="true">Anual <span class="save">-20%</span></button>' +
      "</div>" +

      '<div class="plans-grid">' + cards + "</div>" +
      '<p class="plan-foot-note">Precios en pesos colombianos (COP). La comisión se descuenta solo sobre pedidos completados. Sin permanencia mínima.</p>' +

      '<div class="calculator reveal" id="calculator">' +
      '<div><span class="eyebrow">Calculadora</span><h2 style="font-size:26px;margin:10px 0 6px">¿Cuánto podrías recuperar?</h2>' +
      "<p style=\"font-size:12.5px;color:var(--ink-soft);margin-bottom:22px\">Ajusta los valores de tu negocio y mira una estimación mensual.</p>" +
      '<div class="calc-field"><label for="calcWeekly">Valor del excedente por semana <strong id="weeklyOut">$500.000</strong></label>' +
      '<input id="calcWeekly" type="number" min="50000" max="20000000" step="50000" value="500000" /></div>' +
      '<div class="calc-field"><label for="calcRecovery">Porcentaje que logras vender <strong id="recoveryOut">70%</strong></label>' +
      '<input id="calcRecovery" type="range" min="10" max="100" step="5" value="70" /></div>' +
      '<div class="calc-field"><label for="calcPlan">Plan</label><select id="calcPlan">' +
      '<option value="basic">Básico · 10% comisión</option><option value="pro" selected>Pro · 6% + $49.900/mes</option><option value="impact">Impact · 4% + $149.900/mes</option></select></div>' +
      "</div>" +
      '<div class="calc-result"><div class="label">Recuperación neta estimada al mes</div><div class="big" id="calcNet">$0</div>' +
      '<div class="calc-lines"><div class="calc-line"><span>Ventas recuperadas</span><strong id="calcGross">$0</strong></div>' +
      '<div class="calc-line"><span>Comisión REPLATO</span><strong id="calcFee">$0</strong></div>' +
      '<div class="calc-line"><span>Suscripción mensual</span><strong id="calcSub">$0</strong></div>' +
      '<div class="calc-line"><span>Neto para tu negocio</span><strong id="calcNetLine">$0</strong></div></div>' +
      '<p style="font-size:10px;color:rgba(251,246,236,.5);margin-top:14px;line-height:1.5">Estimación educativa. No incluye impuestos ni costos operativos.</p></div></div>' +

      '<section class="section tight"><div class="section-head"><span class="eyebrow">Preguntas frecuentes</span><h2>Lo que suelen <em>preguntarnos</em>.</h2></div>' +
      '<div class="faq">' +
      faqs.map((f) => '<details class="faq-item"><summary>' + f[0] + "</summary><p>" + f[1] + "</p></details>").join("") +
      "</div></section>" +

      '<div class="final-cta reveal"><div><span class="eyebrow" style="color:var(--lime)">Empieza hoy</span><h2 style="margin-top:12px">Tu primer paquete puede ser el <em>primer kilo rescatado</em>.</h2><p>Publica en menos de dos minutos y descubre cuánto puedes recuperar mañana mismo.</p></div>' +
      '<div class="cta-actions"><a class="btn btn-lime btn-lg" href="#/panel">Publicar excedente</a><a class="btn btn-outline-light btn-lg" href="#/mercado">Explorar mercado</a></div></div>' +
      "</div>";

    document.getElementById("app").innerHTML = html;
    initCalculator();
  };

  R.actions["billing"] = function (el) {
    state.ui.annual = el.dataset.annual === "true";
    R.save();
    R.renderRoute();
  };

  function initCalculator() {
    const weekly = document.getElementById("calcWeekly");
    const recovery = document.getElementById("calcRecovery");
    const planSelect = document.getElementById("calcPlan");
    if (!weekly || !recovery || !planSelect) return;

    const update = function () {
      const w = Math.max(0, Number(weekly.value) || 0);
      const pct = Math.max(0, Math.min(100, Number(recovery.value) || 0));
      const plan = PLANS.find((p) => p.id === planSelect.value) || PLANS[1];
      const gross = w * 4.33 * (pct / 100);
      const fee = gross * plan.rate;
      const sub = plan.monthly;
      const net = gross - fee - sub;

      const set = function (id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
      };
      set("weeklyOut", money(w));
      set("recoveryOut", pct + "%");
      set("calcGross", money(gross));
      set("calcFee", "-" + money(fee));
      set("calcSub", sub ? "-" + money(sub) : "Incluido");
      set("calcNet", money(Math.max(0, net)));
      set("calcNetLine", money(Math.max(0, net)));
    };

    [weekly, recovery, planSelect].forEach(function (el) {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });
    update();
  }

  R.actions["plan"] = function (el) {
    const name = el.dataset.plan;
    const plan = PLANS.find((p) => p.name === name);
    if (!plan) return;
    if (plan.id === "basic") {
      R.openModal({
        title: "Empieza gratis",
        subtitle: "Plan Básico · comisión del 10% por pedido",
        body:
          '<div class="success-box"><div class="success-check">' + icon("check") + "</div><h3>Todo listo para publicar</h3>" +
          "<p>En esta demo el plan Básico ya está activo. Publica tu primer excedente y mira cómo aparece en el mercado.</p></div>" +
          '<ul class="detail-list"><li>Hasta 3 publicaciones activas</li><li>Comisión del 10% solo si vendes</li><li>QR y estadísticas básicas incluidas</li></ul>',
        foot: '<button class="btn btn-ghost" data-close>Más tarde</button><button class="btn btn-primary" data-action="go-panel">Ir a mi panel</button>',
      });
      return;
    }
    R.openModal({
      title: "Solicitar plan " + h(plan.name),
      subtitle: plan.monthly ? money(annualPrice(plan)) + " / mes" : "Gratis",
      body:
        '<p style="font-size:13px;color:var(--ink-soft);line-height:1.6;margin-bottom:16px">Déjanos tus datos y te contactamos para activar el plan, configurar tus sedes y tus métodos de pago.</p>' +
        '<form id="leadForm" autocomplete="off"><input type="hidden" name="plan" value="' + h(plan.name) + '" />' +
        '<div class="field"><label for="leadName">Nombre completo</label><input id="leadName" name="name" type="text" required maxlength="60" placeholder="Tu nombre" /></div>' +
        '<div class="field" style="margin-top:10px"><label for="leadBiz">Nombre del negocio</label><input id="leadBiz" name="business" type="text" required maxlength="70" placeholder="Ej. Panadería El Trigal" /></div>' +
        '<div class="field" style="margin-top:10px"><label for="leadEmail">Correo o WhatsApp</label><input id="leadEmail" name="contact" type="text" required maxlength="80" placeholder="tu@correo.com o +57 300 000 0000" /></div>' +
        '<p style="font-size:10.5px;color:var(--ink-mute);margin-top:12px">Demo académica: no se envía información a ningún servidor.</p></form>',
      foot:
        '<button class="btn btn-ghost" data-close>Cancelar</button>' +
        '<button class="btn btn-primary" type="submit" form="leadForm">Enviar solicitud</button>',
    });
  };

  function annualPrice(plan) {
    return state.ui.annual ? plan.annual : plan.monthly;
  }

  R.actions["go-panel"] = function () {
    R.closeModal();
    R.navigate("#/panel");
  };

  R.forms.leadForm = function (form) {
    const data = new FormData(form);
    const plan = String(data.get("plan") || "");
    const name = String(data.get("name") || "").trim();
    const business = String(data.get("business") || "").trim();
    const contact = String(data.get("contact") || "").trim();
    if (name.length < 2 || business.length < 2 || contact.length < 5) {
      R.toast("Revisa los datos", "Completa nombre, negocio y un medio de contacto.", "!");
      return;
    }
    R.closeModal();
    R.toast("Solicitud enviada", "Te contactaremos para activar el plan " + plan + ".", "✓");
  };
})();
