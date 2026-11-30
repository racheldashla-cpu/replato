/* REPLATO — mis pedidos y códigos QR */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon } = R;

  const ordersState = { tab: "active" };

  R.views.orders = function () {
    const mine = state.orders.filter((o) => o.mine);
    const active = mine.filter((o) => o.status === "reserved");
    const picked = mine.filter((o) => o.status === "picked");
    let list = mine;
    if (ordersState.tab === "active") list = active;
    else if (ordersState.tab === "picked") list = picked;
    list = list.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const impact = R.myImpact();

    const card = function (o) {
      const off = R.offer(o.offerId);
      const gradient = off ? off.gradient : "mint";
      const biz = off ? R.biz(off.businessId) : null;
      return (
        '<article class="order-card">' +
        '<div class="order-thumb grad-' + gradient + '">' + h(o.emoji) + "</div>" +
        '<div class="order-main"><h3>' + h(o.title) + "</h3>" +
        '<div class="biz">' + h(o.businessName) + "</div>" +
        '<div class="order-meta">' + R.statusPill(o.status) +
        "<span>" + icon("qr") + o.code + "</span>" +
        "<span>" + icon("bag") + o.qty + " paquete" + (o.qty > 1 ? "s" : "") + "</span>" +
        (o.status === "reserved" && off ? "<span>" + icon("clock") + R.pickupLabel(off) + "</span>" : "") +
        (o.status === "picked" ? "<span>" + icon("check") + "Recogido " + R.shortDate(o.pickedAt || o.createdAt) + "</span>" : "") +
        "</div></div>" +
        '<div class="order-side"><div class="order-code"><small>Total</small><strong>' + money(o.total) + "</strong></div>" +
        '<div class="order-actions"><button class="mini-btn" data-action="view-qr" data-id="' + o.id + '">' + icon("qr") + " Ver QR</button>" +
        (o.status === "reserved"
          ? '<button class="mini-btn danger" data-action="cancel-order" data-id="' + o.id + '">Cancelar</button>'
          : '<button class="mini-btn" data-action="repeat-order" data-id="' + o.id + '">Repetir</button>') +
        "</div></div></article>"
      );
    };

    const html =
      '<div class="container">' +
      '<div class="page-head"><div class="page-head-row"><div>' +
      '<span class="eyebrow">Tus reservas</span>' +
      "<h1>Mis pedidos</h1>" +
      "<p>Aquí vive tu código QR. Muéstralo al recoger, revisa tus pedidos anteriores y repite tus favoritos.</p>" +
      '</div><a class="btn btn-primary" href="#/mercado">' + icon("search") + "Explorar mercado</a></div></div>" +

      '<div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:26px">' +
      '<div class="kpi"><div class="kpi-label">' + icon("bag") + 'Reservas activas</div><strong>' + active.length + "</strong><small>Listas para recoger</small></div>" +
      '<div class="kpi"><div class="kpi-label">' + icon("checkCircle") + 'Pedidos recogidos</div><strong>' + picked.length + "</strong><small>" + impact.kg + " kg rescatados por ti</small></div>" +
      '<div class="kpi accent"><div class="kpi-label">' + icon("wallet") + 'Tu ahorro</div><strong>' + money(impact.saved) + "</strong><small>Frente al precio normal</small></div>" +
      "</div>" +

      '<div class="tabs" role="tablist">' +
      '<button class="tab ' + (ordersState.tab === "active" ? "active" : "") + '" data-action="tab-orders" data-tab="active">Activos (' + active.length + ")</button>" +
      '<button class="tab ' + (ordersState.tab === "picked" ? "active" : "") + '" data-action="tab-orders" data-tab="picked">Recogidos (' + picked.length + ")</button>" +
      '<button class="tab ' + (ordersState.tab === "all" ? "active" : "") + '" data-action="tab-orders" data-tab="all">Todos (' + mine.length + ")</button>" +
      "</div>" +

      '<div class="orders-list">' +
      (list.length
        ? list.map(card).join("")
        : '<div class="empty-state"><div class="big">🛍️</div><h3>No hay pedidos en esta sección</h3><p>Explora el mercado y reserva tu primer paquete sorpresa.</p><a class="btn btn-primary" href="#/mercado">Ver paquetes disponibles</a></div>') +
      "</div>" +

      '<div class="market-note" style="margin-top:26px"><span class="emoji">🔐</span><span><strong>¿Cómo funciona el QR?</strong> Cada pedido tiene un código único. El negocio lo escanea al entregarte el paquete y el pedido pasa a “Recogido”. Si tienes problemas, muestra tu código de respaldo.</span></div>' +
      "</div>";

    document.getElementById("app").innerHTML = html;
  };

  R.actions["tab-orders"] = function (el) {
    ordersState.tab = el.dataset.tab;
    R.renderRoute();
  };

  R.actions["view-qr"] = function (el) {
    openOrderQr(el.dataset.id);
  };

  function openOrderQr(id) {
    const o = state.orders.find((x) => x.id === id);
    if (!o) return;
    const off = R.offer(o.offerId);
    const b = off ? R.biz(off.businessId) : null;
    const isPicked = o.status === "picked";
    const isCancelled = o.status === "cancelled";
    R.openModal({
      title: isPicked ? "Pedido recogido" : isCancelled ? "Pedido cancelado" : "Tu código de recogida",
      subtitle: h(o.title) + " · " + h(o.businessName),
      body:
        '<div class="success-box">' +
        (isPicked
          ? '<div class="success-check">' + icon("check") + "</div>"
          : isCancelled
            ? '<div class="success-check" style="background:var(--cream-2);color:var(--ink-mute)">' + icon("x") + "</div>"
            : "") +
        '<div class="code-chip">' + icon("qr") + o.code + "</div>" +
        '<div class="qr-full">' + R.qrSvg("REPLATO|" + o.code + "|" + o.businessName + "|" + o.qty) + "</div>" +
        '<p style="margin-top:12px">' +
        (isPicked
          ? "Este pedido ya fue entregado. ¡Gracias por rescatar " + o.kg + " kg de alimentos!"
          : isCancelled
            ? "Esta reserva fue cancelada y el cupo volvió al negocio."
            : "Muestra este código en <strong>" + h(o.businessName) + "</strong> durante la ventana de recogida. El negocio lo escaneará para confirmar la entrega.") +
        "</p>" +
        '<div class="code-chip" style="background:var(--lime-soft);border-color:#d6e9a0">Código de respaldo: ' + h(o.code) + "</div>" +
        "</div>" +
        (!isPicked && !isCancelled && off
          ? '<div class="detail-info" style="margin-top:6px"><div class="info-box"><span>' + icon("clock") + 'Recogida</span><strong>' + R.pickupLabel(off) + "</strong></div>" +
            '<div class="info-box"><span>' + icon("pin") + 'Punto</span><strong>' + h(b ? b.address : o.businessName) + "</strong></div></div>" +
            '<div class="how-list" style="margin-top:16px"><div class="how-item">Llega dentro de la ventana de recogida.</div><div class="how-item">Muestra el QR o dicta tu código de respaldo.</div><div class="how-item">El negocio valida la entrega y tu pedido queda completado.</div></div>'
          : "") +
        (isPicked
          ? '<div class="personal-impact" style="margin-top:16px"><h3>🌱 Impacto de este pedido</h3><p>Evitaste que ' + o.kg + " kg de comida terminaran en la basura. Equivale a " + Math.round(o.kg * 2.4) + " platos y " + Math.round(o.kg * 2.5) + " kg de CO₂ evitado.</p></div>"
          : ""),
      foot:
        (!isPicked && !isCancelled && b
          ? '<button class="btn btn-ghost" data-close>Cerrar</button><button class="btn btn-primary" id="scanBtn">' + icon("check") + "Simular escaneo en el negocio</button>"
          : '<button class="btn btn-ghost" data-close>Cerrar</button><button class="btn btn-primary" data-action="go-market">Ver más paquetes</button>'),
      onMount: function (modal) {
        const scan = document.getElementById("scanBtn");
        if (scan) {
          scan.addEventListener("click", function () {
            markPicked(o.id);
          });
        }
      },
    });
  }

  async function markPicked(id) {
    const o = state.orders.find((x) => x.id === id);
    if (!o || o.status !== "reserved") return;
    try {
      const result = await window.REPLATO_API.updateOrder(o.id, "picked");
      R.addNotification({
        icon: "🌱",
        title: "Pedido completado",
        body: "Rescataste " + result.order.kg + " kg de alimentos en " + result.order.businessName + ". ¡Gracias!",
        link: "#/impacto",
      });
      R.closeModal();
      R.renderRoute();
      R.toast("¡Pedido recogido!", "Sumaste " + result.order.kg + " kg a tu impacto. Disfrútalo.", "🌱");
    } catch (err) {
      R.toast("No se pudo completar", err && err.message ? err.message : "Inténtalo de nuevo.", "!");
    }
  }

  R.actions["cancel-order"] = function (el) {
    const id = el.dataset.id;
    const o = state.orders.find((x) => x.id === id);
    if (!o) return;
    R.confirmAction({
      title: "¿Cancelar esta reserva?",
      message: "El cupo volverá al mercado para que otra persona pueda aprovecharlo. Esta acción no se puede deshacer.",
      confirmLabel: "Sí, cancelar reserva",
      cancelLabel: "Mantener reserva",
      onConfirm: async function () {
        try {
          await window.REPLATO_API.updateOrder(o.id, "cancelled");
          R.renderRoute();
          R.toast("Reserva cancelada", "El paquete volvió al mercado.", "↺");
        } catch (err) {
          R.toast("No se pudo cancelar", err && err.message ? err.message : "Inténtalo de nuevo.", "!");
        }
      },
    });
  };

  R.actions["repeat-order"] = function (el) {
    const id = el.dataset.id;
    const o = state.orders.find((x) => x.id === id);
    if (!o) return;
    const off = R.offer(o.offerId);
    if (!off || !off.active || off.remaining <= 0) {
      R.toast("Ya no está disponible", "Ese paquete no tiene cupos. Mira otras opciones parecidas.", "!");
      R.navigate("#/mercado");
      return;
    }
    if (R.openOffer) R.openOffer(off.id);
    else R.navigate("#/mercado");
  };
})();
