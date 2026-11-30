/* REPLATO — mercado, detalle de oferta y reservas */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon } = R;

  const marketState = { cat: "Todo", q: "", sort: "reco" };
  let reserveState = { id: null, qty: 1 };

  /* ---------------- Vista del mercado ---------------- */

  R.views.market = function () {
    const cats = ["Todo"].concat(Array.from(new Set(state.offers.map((o) => o.category))));
    const html =
      '<div class="container">' +
      '<div class="page-head"><div class="page-head-row"><div>' +
      '<span class="eyebrow">Mercado de oportunidades</span>' +
      "<h1>Encuentra comida rica, <span style=\"background:linear-gradient(transparent 63%,var(--lime) 63%)\">salva el planeta</span>.</h1>" +
      "<p>Paquetes de negocios cerca de ti, con descuentos reales y una hora de recogida clara. Reserva, paga y recoge con QR.</p>" +
      '</div><a class="btn btn-ghost" href="#/panel">' + icon("store") + "Publicar excedente</a></div></div>" +
      '<div class="market-toolbar">' +
      '<div class="search-box">' + icon("search") +
      '<input id="marketSearch" type="search" placeholder="Busca panadería, sushi, frutas…" value="' + h(marketState.q) + '" aria-label="Buscar paquetes" />' +
      "</div>" +
      '<div class="select-wrap"><select id="marketSort" aria-label="Ordenar resultados">' +
      '<option value="reco"' + (marketState.sort === "reco" ? " selected" : "") + ">Recomendados</option>" +
      '<option value="price"' + (marketState.sort === "price" ? " selected" : "") + ">Menor precio</option>" +
      '<option value="discount"' + (marketState.sort === "discount" ? " selected" : "") + ">Mayor descuento</option>" +
      '<option value="stock"' + (marketState.sort === "stock" ? " selected" : "") + ">Últimos cupos</option>" +
      "</select></div></div>" +
      '<div class="chips" id="marketChips">' +
      cats
        .map(
          (c) =>
            '<button class="chip ' + (marketState.cat === c ? "active" : "") + '" data-action="mcat" data-cat="' + h(c) + '">' + h(c) + "</button>"
        )
        .join("") +
      "</div>" +
      '<div class="market-note"><span class="emoji">💡</span><span>Los cupos son limitados y se actualizan en tiempo real. <strong>Reserva antes de que se agoten</strong> y recoge dentro de la ventana indicada.</span></div>' +
      '<div id="marketCount" style="font-size:12px;color:var(--ink-mute);font-weight:700;margin-bottom:14px"></div>' +
      '<div class="offers-grid" id="marketGrid"></div>' +
      '<div style="text-align:center;margin-top:34px"><button class="btn btn-ghost" data-action="open-pitch">' + icon("sparkles") + "Ver el pitch del proyecto</button></div>" +
      "</div>";

    document.getElementById("app").innerHTML = html;
    paintMarket();

    const search = document.getElementById("marketSearch");
    const sort = document.getElementById("marketSort");
    if (search) {
      search.addEventListener("input", function () {
        marketState.q = this.value;
        paintMarket();
      });
    }
    if (sort) {
      sort.addEventListener("change", function () {
        marketState.sort = this.value;
        paintMarket();
      });
    }
  };

  function filteredOffers() {
    const q = marketState.q.trim().toLowerCase();
    let list = state.offers.filter((o) => o.active && o.remaining > 0);
    if (marketState.cat !== "Todo") list = list.filter((o) => o.category === marketState.cat);
    if (q) {
      list = list.filter(function (o) {
        const b = R.biz(o.businessId);
        const hay = [o.title, o.desc, o.category, o.contents.join(" "), b ? b.name : ""].join(" ").toLowerCase();
        return hay.indexOf(q) !== -1;
      });
    }
    const listCopy = list.slice();
    if (marketState.sort === "price") listCopy.sort((a, b) => a.price - b.price);
    else if (marketState.sort === "discount") {
      listCopy.sort((a, b) => (1 - a.price / a.originalPrice) < (1 - b.price / b.originalPrice) ? 1 : -1);
    } else if (marketState.sort === "stock") listCopy.sort((a, b) => a.remaining - b.remaining);
    else {
      listCopy.sort(function (a, b) {
        if (!!b.surprise - !!a.surprise !== 0) return !!b.surprise - !!a.surprise;
        const ba = R.biz(a.businessId);
        const bb = R.biz(b.businessId);
        return (bb ? bb.rating : 0) - (ba ? ba.rating : 0);
      });
    }
    return listCopy;
  }

  function paintMarket() {
    const grid = document.getElementById("marketGrid");
    if (!grid) return;
    const list = filteredOffers();
    grid.innerHTML = list.length
      ? list.map(R.offerCard).join("")
      : '<div class="empty-state"><div class="big">🔍</div><h3>No encontramos paquetes</h3><p>Prueba con otra categoría o borra la búsqueda para ver todo el mercado.</p><button class="btn btn-primary" data-action="clear-filters">Ver todo el mercado</button></div>';
    const count = document.getElementById("marketCount");
    if (count) {
      const total = state.offers.filter((o) => o.active && o.remaining > 0).length;
      count.textContent =
        list.length === total
          ? total + " paquetes disponibles ahora"
          : list.length + " de " + total + " paquetes disponibles";
    }
    const chips = document.getElementById("marketChips");
    if (chips) {
      Array.from(chips.children).forEach(function (chip) {
        chip.classList.toggle("active", chip.dataset.cat === marketState.cat);
      });
    }
  }

  R.actions["mcat"] = function (el) {
    marketState.cat = el.dataset.cat;
    paintMarket();
  };

  R.actions["clear-filters"] = function () {
    marketState.cat = "Todo";
    marketState.q = "";
    marketState.sort = "reco";
    R.renderRoute();
  };

  /* ---------------- Detalle de la oferta ---------------- */

  R.actions["open-offer"] = function (el) {
    openOffer(el.dataset.id);
  };

  const payments = [
    { value: "Nequi", label: "🟣 Nequi" },
    { value: "Daviplata", label: "🔴 Daviplata" },
    { value: "Tarjeta", label: "💳 Tarjeta" },
    { value: "Efectivo al recoger", label: "💵 Efectivo" },
  ];

  function openOffer(id) {
    const o = R.offer(id);
    if (!o) return;
    const b = R.biz(o.businessId);
    if (!o.active || o.remaining <= 0) {
      R.openModal({
        title: "Este paquete ya se agotó",
        body:
          '<div class="modal-media grad-' + o.gradient + '"><span class="emoji">' + h(o.emoji) + '</span></div>' +
          '<p style="font-size:14px;color:var(--ink-soft);line-height:1.6">' + h(o.title) + " de " + h(b ? b.name : "un negocio aliado") +
          " no tiene cupos disponibles. Mira otros paquetes activos: cada reserva evita que se desperdicie comida.</p>",
        foot: '<button class="btn btn-ghost" data-close>Cerrar</button><button class="btn btn-primary" data-action="go-market">Ver otros paquetes</button>',
      });
      return;
    }
    reserveState = { id: o.id, qty: 1 };
    const off = Math.round((1 - o.price / o.originalPrice) * 100);
    const body =
      '<div class="modal-media grad-' + o.gradient + '"><span class="pill dark">' + (o.surprise ? "✨ Sorpresa" : h(o.category)) + "</span>" +
      (off > 0 ? '<span class="pill coral right">-' + off + "%</span>" : "") +
      '<span class="emoji">' + h(o.emoji) + "</span></div>" +
      '<div class="detail-biz"><span class="business-avatar">' + h(b ? b.emoji : "🏪") + "</span>" + h(b ? b.name : "Negocio aliado") +
      (b && b.verified ? icon("checkCircle", "verified") : "") +
      '<span style="margin-left:auto;font-size:11px;color:var(--ink-mute)">★ ' + (b ? b.rating.toFixed(1) : "4.8") + "</span></div>" +
      '<h3 style="font-size:22px;margin-bottom:6px">' + h(o.title) + "</h3>" +
      '<p style="font-size:13px;color:var(--ink-soft);line-height:1.6">' + h(o.desc) + "</p>" +
      '<div class="detail-price"><strong>' + money(o.price) + "</strong><s>" + money(o.originalPrice) + "</s>" +
      '<span class="pill amber">Ahorras ' + money(o.originalPrice - o.price) + "</span></div>" +
      '<ul class="detail-list">' +
      o.contents.map((c) => "<li>" + h(c) + "</li>").join("") +
      "</ul>" +
      '<div class="detail-info">' +
      '<div class="info-box"><span>' + icon("clock") + "Recogida</span><strong>" + R.pickupLabel(o) + "</strong></div>" +
      '<div class="info-box"><span>' + icon("box") + "Disponibles</span><strong>" + o.remaining + " de " + o.total + " paquetes</strong></div>" +
      '<div class="info-box" style="grid-column:1/-1"><span>' + icon("pin") + "Punto de recogida</span><strong>" + h(b ? b.address : "Dirección del negocio") + "</strong></div>" +
      "</div>" +
      '<div class="qty-row"><div class="label">¿Cuántos paquetes?<small>Máximo 5 por reserva</small></div>' +
      '<div class="stepper"><button type="button" id="minusBtn" data-action="qty" data-delta="-1" aria-label="Quitar un paquete">−</button>' +
      '<span id="reserveQty">1</span>' +
      '<button type="button" id="plusBtn" data-action="qty" data-delta="1" aria-label="Agregar un paquete">+</button></div></div>' +
      '<form id="reserveForm" autocomplete="off">' +
      '<div class="field"><label for="reserveName">¿A nombre de quién reservas?</label>' +
      '<input id="reserveName" name="name" type="text" maxlength="60" value="' + h(state.profile.name) + '" required /></div>' +
      '<div class="field" style="margin-top:12px"><label>Método de pago</label><div class="pay-methods">' +
      payments
        .map(
          (p, i) =>
            '<label class="pay-opt ' + (i === 0 ? "selected" : "") + '"><input type="radio" name="pay" value="' + h(p.value) + '"' + (i === 0 ? " checked" : "") + " />" + p.label + "</label>"
        )
        .join("") +
      "</div></div>" +
      '<div class="summary"><div class="summary-line"><span>Subtotal</span><span id="reserveSubtotal">' + money(o.price) + "</span></div>" +
      '<div class="summary-line"><span class="save">Ahorro frente al precio normal</span><span class="save" id="reserveSaving">' + money(o.originalPrice - o.price) + "</span></div>" +
      '<div class="summary-line"><span>Total a pagar</span><span id="reserveTotal">' + money(o.price) + "</span></div></div>" +
      '<p style="font-size:10.5px;color:var(--ink-mute);margin-top:9px;line-height:1.5">Al confirmar aceptas la ventana de recogida. El negocio recibe el 92% y REPLATO retiene una comisión del 8%.</p>' +
      "</form>";

    R.openModal({
      title: "Reserva tu paquete",
      subtitle: h(b ? b.name : "Negocio aliado") + " · " + R.pickupLabel(o),
      wide: true,
      body: body,
      foot:
        '<button class="btn btn-ghost" data-close>Cancelar</button>' +
        '<button class="btn btn-primary" type="submit" form="reserveForm" id="reserveSubmit">Confirmar reserva · ' + money(o.price) + "</button>",
      onMount: function (modal) {
        modal.querySelectorAll('input[name="pay"]').forEach(function (radio) {
          radio.addEventListener("change", function () {
            modal.querySelectorAll(".pay-opt").forEach((l) => l.classList.remove("selected"));
            if (this.checked && this.closest(".pay-opt")) this.closest(".pay-opt").classList.add("selected");
          });
        });
        updateReserveUI();
      },
    });
  }

  function updateReserveUI() {
    const o = R.offer(reserveState.id);
    if (!o) return;
    const qtyEl = document.getElementById("reserveQty");
    if (!qtyEl) return;
    qtyEl.textContent = reserveState.qty;
    const total = o.price * reserveState.qty;
    const saving = (o.originalPrice - o.price) * reserveState.qty;
    const set = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set("reserveSubtotal", money(total));
    set("reserveSaving", money(saving));
    set("reserveTotal", money(total));
    set("reserveSubmit", "Confirmar reserva · " + money(total));
    const minus = document.getElementById("minusBtn");
    const plus = document.getElementById("plusBtn");
    if (minus) minus.disabled = reserveState.qty <= 1;
    if (plus) plus.disabled = reserveState.qty >= Math.min(5, o.remaining);
  }

  R.actions["qty"] = function (el) {
    const o = R.offer(reserveState.id);
    if (!o) return;
    const delta = Number(el.dataset.delta) || 0;
    reserveState.qty = Math.max(1, Math.min(Math.min(5, o.remaining), reserveState.qty + delta));
    updateReserveUI();
  };

  R.actions["go-market"] = function () {
    R.closeModal();
    R.navigate("#/mercado");
  };

  R.forms["reserveForm"] = async function (form) {
    const o = R.offer(reserveState.id);
    if (!o) return;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const method = String(data.get("pay") || "Nequi");
    if (name.length < 2) {
      R.toast("Falta tu nombre", "Escribe el nombre de quien recogerá el pedido.", "!");
      const input = form.querySelector('[name="name"]');
      if (input) input.focus();
      return;
    }
    if (!R.currentAccount()) {
      R.toast("Inicia sesión", "Necesitas una cuenta para reservar un paquete.", "🔐");
      R.closeModal();
      R.navigate("#/acceder");
      return;
    }

    const submit = document.getElementById("reserveSubmit");
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Procesando…";
    }

    try {
      const result = await window.REPLATO_API.createOrder({
        offerId: o.id,
        qty: reserveState.qty,
        name: name,
        method: method,
      });
      R.closeModal();
      R.renderRoute();
      showSuccess(result.order);
      R.toast("¡Reserva confirmada!", "Tu código QR está en Mis pedidos.", "✓");
    } catch (err) {
      R.toast("No se pudo reservar", err && err.message ? err.message : "Inténtalo de nuevo.", "!");
      if (submit) {
        submit.disabled = false;
        submit.textContent = "Confirmar reserva · " + R.money(o.price * reserveState.qty);
      }
    }
  };

  R.openOffer = openOffer;

  function showSuccess(order) {
    const o = R.offer(order.offerId);
    R.openModal({
      title: "",
      body:
        '<div class="success-box"><div class="success-check">' + icon("check") + "</div>" +
        "<h3>¡Reserva confirmada!</h3>" +
        "<p>Tu pedido está apartado. Muestra este código QR en <strong>" + h(order.businessName) + "</strong> durante la ventana de recogida.</p>" +
        '<div class="code-chip">' + icon("qr") + order.code + "</div>" +
        '<div class="qr-full">' + R.qrSvg("REPLATO|" + order.code + "|" + order.businessName) + "</div>" +
        '<p style="margin-top:12px;font-size:11.5px"><strong>' + h(R.pickupLabel(o)) + "</strong>" + (o ? " · " + h(R.biz(o.businessId).address) : "") + "</p></div>",
      foot:
        '<button class="btn btn-ghost" id="successContinue">Seguir explorando</button>' +
        '<button class="btn btn-primary" id="successOrders">Ver mis pedidos</button>',
      onMount: function (modal) {
        const c = document.getElementById("successContinue");
        const g = document.getElementById("successOrders");
        if (c) c.addEventListener("click", function () { R.closeModal(); R.renderRoute(); });
        if (g) g.addEventListener("click", function () { R.closeModal(); R.navigate("#/pedidos"); });
      },
    });
  }
})();
