/* REPLATO — panel del negocio */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon } = R;

  const EMOJIS = ["🥐", "🥖", "🍰", "🥗", "🧺", "☕", "🍣", "🍓", "🍮", "🛒", "🍲", "🥛"];
  const CATS = ["Panadería", "Café", "Restaurante", "Supermercado", "Pastelería", "Frutería"];

  function renderAccessGate(acct) {
    const isNonprofit = acct && acct.role === "nonprofit";
    const title = isNonprofit ? "Tu espacio de donaciones está en otra puerta" : "Esta zona es para negocios";
    const text = isNonprofit
      ? "Las organizaciones no publican excedentes: solicitan y reciben donaciones. Tu panel está en la sección de Donaciones comunitarias."
      : acct
        ? "Tu cuenta es de " + R.roleLabel(acct.role).toLowerCase() + ". Para publicar excedentes, gestionar reservas y ver tu índice de rescate necesitas una cuenta de negocio."
        : "Inicia sesión con una cuenta de negocio para publicar excedentes, gestionar reservas y medir tu impacto.";

    const demo = (state.accounts || []).map(function (a) {
      return (
        '<button class="access-account" data-action="demo-login" data-account="' + h(a.id) + '">' +
        '<span class="demo-emoji" aria-hidden="true">' + h(a.emoji) + "</span>" +
        "<span><strong>" + h(a.name) + "</strong><small>" + h(R.roleLabel(a.role)) + " · " + h(a.email) + "</small></span>" +
        '<span class="demo-arrow">→</span></button>'
      );
    }).join("");

    document.getElementById("app").innerHTML =
      '<div class="container"><div class="access-gate">' +
      '<div class="access-icon">' + R.icon("lock") + "</div>" +
      '<span class="eyebrow">Acceso por rol</span>' +
      "<h1>" + title + "</h1>" +
      "<p>" + R.h(text) + "</p>" +
      '<div class="access-actions">' +
      '<button class="btn btn-primary" data-action="demo-login" data-account="u-business">' + R.icon("store") + "Entrar como negocio demo</button>" +
      (isNonprofit
        ? '<a class="btn btn-ghost" href="#/donaciones">' + R.icon("heart") + "Ir a donaciones</a>"
        : '<a class="btn btn-ghost" href="#/acceder">' + R.icon("user") + "Ver todas las cuentas</a>") +
      "</div>" +
      '<div class="access-note">' + R.icon("info") + "<span>Admin y negocio pueden publicar. Cliente y organización ven la plataforma desde su propio rol. Así funcionan los permisos.</span></div>" +
      '<div class="access-accounts">' + demo + "</div>" +
      "</div></div>";
  }

  R.views.panel = function () {
    const acct = R.currentAccount();
    if (!acct || (acct.role !== "business" && acct.role !== "admin")) {
      renderAccessGate(acct);
      return;
    }
    const isAdmin = acct.role === "admin";
    let b = isAdmin
      ? R.biz(state.ui.selectedBusiness) || state.businesses[0]
      : R.biz(acct.businessId) || state.businesses[0];
    if (!b) return;
    state.ui.selectedBusiness = b.id;
    const st = R.businessStats(b.id);
    const commission = Math.round(st.revenue * 0.08);
    const net = st.revenue - commission;
    const series = R.weeklySeries(st.orders, (o) => o.kg);
    const weekKg = R.sum(series, (s) => s.value);

    const options = isAdmin
      ? state.businesses
          .map((x) => '<option value="' + x.id + '"' + (x.id === b.id ? " selected" : "") + ">" + h(x.name) + "</option>")
          .join("")
      : "";

    const rows = st.orders.slice(0, 6);

    const html =
      '<div class="container">' +
      '<div class="page-head"><div class="page-head-row"><div>' +
      '<span class="eyebrow">Panel del negocio</span>' +
      "<h1>Tu negocio, <span style=\"background:linear-gradient(transparent 63%,var(--lime) 63%)\">sin desperdicio</span>.</h1>" +
      "<p>Publica excedentes, revisa tus reservas y descubre cuánto estás rescatando cada semana.</p>" +
      '</div><button class="btn btn-primary" data-action="scroll-publish">' + icon("plus") + "Nueva publicación</button></div></div>" +

      '<div class="biz-switcher">' +
      '<span class="biz-avatar grad-' + b.gradient + '">' + h(b.emoji) + "</span>" +
      "<div>" +
      (isAdmin
        ? '<select id="businessSelect" aria-label="Seleccionar negocio">' + options + "</select>"
        : '<div class="biz-static"><strong>' + h(b.name) + '</strong><span class="role-badge business">Tu negocio</span></div>') +
      '<div class="biz-meta">' + h(b.category) + " · " + h(b.address) + " · Plan " + h(b.plan) + "</div></div>" +
      '<div class="spacer"></div>' +
      '<span class="pill soft">' + (b.verified ? "✓ Negocio verificado" : "En verificación") + "</span>" +
      (isAdmin ? '<span class="pill soft">' + icon("shield") + " Modo admin</span>" : "") +
      '<button class="mini-btn" data-action="send-alert">' + icon("bell") + " Avisar a clientes</button>" +
      "</div>" +

      '<div class="kpi-grid">' +
      '<div class="kpi"><div class="kpi-label">' + icon("wallet") + 'Ventas recuperadas</div><strong>' + money(st.revenue) + "</strong><small>Neto tras comisión: " + money(net) + "</small></div>" +
      '<div class="kpi"><div class="kpi-label">' + icon("bag") + 'Pedidos completados</div><strong>' + st.count + "</strong><small>" + st.active + " publicaciones activas</small></div>" +
      '<div class="kpi"><div class="kpi-label">' + icon("leaf") + 'Alimentos rescatados</div><strong>' + st.kg + " kg</strong><small>" + Math.round(st.kg * 2.4) + " platos equivalentes</small></div>" +
      '<div class="kpi accent"><div class="kpi-label">' + icon("chart") + 'Índice de rescate</div><strong>' + st.index + "%</strong><small>De lo publicado que se vendió</small></div>" +
      "</div>" +

      '<div class="panel-grid"><div>' +
      '<div class="card" id="publishCard"><div class="card-head"><div><h2>Publicar excedente</h2><p>Convierte lo que sobró hoy en una venta y en impacto.</p></div><span class="pill amber">2 min</span></div>' +
      '<form class="publish-form" id="publishForm" autocomplete="off">' +
      '<div class="field"><label for="pubTitle">¿Qué vas a publicar?</label><input id="pubTitle" name="title" type="text" maxlength="70" required placeholder="Ej. Paquete sorpresa de panadería" /></div>' +
      '<div class="form-row"><div class="field"><label for="pubCategory">Categoría</label><select id="pubCategory" name="category">' +
      CATS.map((c) => '<option value="' + c + '">' + c + "</option>").join("") +
      "</select></div>" +
      '<div class="field"><label>Ícono del paquete</label><div class="emoji-options" id="emojiOptions">' +
      EMOJIS.map((e, i) => '<button type="button" class="emoji-opt ' + (i === 0 ? "selected" : "") + '" data-emoji="' + e + '" aria-label="Elegir ' + e + '">' + e + "</button>").join("") +
      '</div><input type="hidden" name="emoji" id="pubEmoji" value="🥐" /></div></div>' +
      '<div class="field"><label for="pubContents">Contenido del paquete</label><textarea id="pubContents" name="contents" required placeholder="Ej. 6 panes artesanales, 2 croissants, 1 porción de torta"></textarea><span class="hint">Separa cada producto con una coma.</span></div>' +
      '<div class="field"><label for="pubDesc">Descripción corta (opcional)</label><input id="pubDesc" name="desc" type="text" maxlength="140" placeholder="Ej. Lo mejor del horneado del día, siempre fresco." /></div>' +
      '<div class="form-row"><div class="field"><label for="pubOriginal">Precio normal (COP)</label><input id="pubOriginal" name="original" type="number" min="1000" step="100" value="20000" required /></div>' +
      '<div class="field"><label for="pubPrice">Precio REPLATO (COP)</label><input id="pubPrice" name="price" type="number" min="500" step="100" value="7900" required /><span class="hint">Debe ser menor al precio normal.</span></div></div>' +
      '<div class="form-row"><div class="field"><label for="pubQty">Cantidad de paquetes</label><input id="pubQty" name="qty" type="number" min="1" max="50" value="10" required /></div>' +
      '<div class="field"><label for="pubKg">Peso aprox. por paquete (kg)</label><input id="pubKg" name="kg" type="number" min="0.1" max="30" step="0.1" value="1.2" required /></div></div>' +
      '<div class="form-row"><div class="field"><label for="pubFrom">Recogida desde</label><input id="pubFrom" name="from" type="time" value="18:00" required /></div>' +
      '<div class="field"><label for="pubTo">Recogida hasta</label><input id="pubTo" name="to" type="time" value="20:00" required /></div></div>' +
      '<label class="checkbox-row"><input type="checkbox" name="surprise" checked /> Es un paquete sorpresa (el cliente no elige el contenido exacto)</label>' +
      '<button class="btn btn-primary btn-block" type="submit">' + icon("plus") + "Publicar en el mercado</button>" +
      '<p style="font-size:10.5px;color:var(--ink-mute);text-align:center;margin-top:-3px">Recibirás una notificación en la demo y el paquete aparecerá en el mercado al instante.</p>' +
      "</form></div>" +

      '<div class="card" style="margin-top:20px"><div class="card-head"><div><h2>Mis publicaciones</h2><p>' + st.offers.length + " publicaciones · " + st.remaining + " cupos disponibles</p></div></div>" +
      '<div>' +
      (st.offers.length
        ? st.offers
            .slice()
            .sort((a, c) => new Date(c.createdAt) - new Date(a.createdAt))
            .map(
              (o) =>
                '<div class="listing"><div class="listing-thumb grad-' + o.gradient + '">' + h(o.emoji) + "</div>" +
                '<div class="listing-main"><strong>' + h(o.title) + "</strong><span>" + money(o.price) + " · quedan " + o.remaining + " de " + o.total + " · " + (o.active ? "Activa" : "Pausada") + "</span></div>" +
                '<div class="listing-actions"><button class="mini-btn" data-action="toggle-offer" data-id="' + o.id + '" aria-label="' + (o.active ? "Pausar" : "Activar") + '">' + icon(o.active ? "pause" : "play") + "</button>" +
                '<button class="mini-btn danger" data-action="delete-offer" data-id="' + o.id + '" aria-label="Eliminar publicación">' + icon("trash") + "</button></div></div>"
            )
            .join("")
        : '<div class="empty-state" style="padding:34px 20px"><div class="big">📦</div><h3>Aún no has publicado nada</h3><p>Tu primer paquete puede estar en el mercado en dos minutos.</p></div>') +
      "</div></div>" +
      "</div>" +

      '<div>' +
      '<div class="card"><div class="card-head"><div><h2>Índice de rescate</h2><p>Tu métrica de aprovechamiento</p></div></div>' +
      '<div class="ring-wrap"><div class="ring"><svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="45"></circle>' +
      '<circle class="value" cx="50" cy="50" r="45" style="stroke-dashoffset:' + (283 - (283 * st.index) / 100) + '"></circle></svg>' +
      '<span class="ring-label">' + st.index + "%</span></div>" +
      "<div class=\"ring-copy\"><h4>Muy bien encaminado</h4><p>De los paquetes que publicaste, este porcentaje ya encontró un cliente. Cada punto que sube es comida que no se pierde.</p></div></div>" +
      '<div style="margin-top:16px">' +
      '<div class="panel-stat-row"><span>Paquetes publicados</span><strong>' + st.capacity + "</strong></div>" +
      '<div class="panel-stat-row"><span>Paquetes vendidos</span><strong>' + (st.capacity - st.remaining) + "</strong></div>" +
      '<div class="panel-stat-row"><span>Cupos por vender</span><strong>' + st.remaining + "</strong></div>" +
      '<div class="panel-stat-row"><span>Comisión REPLATO (8%)</span><strong>' + money(commission) + "</strong></div>" +
      "</div></div>" +

      '<div class="card" style="margin-top:20px"><div class="card-head"><div><h2>Alimentos rescatados</h2><p>Últimos 7 días · ' + weekKg + ' kg</p></div></div>' +
      R.barChart(series, " kg") +
      '<div class="legend"><span class="legend-item"><span class="legend-dot" style="background:var(--green-500)"></span>kg rescatados por día</span></div></div>' +

      '<div class="card" style="margin-top:20px"><div class="card-head"><div><h2>Alerta de oportunidad</h2><p>Haz que tus clientes vuelvan</p></div></div>' +
      '<p style="font-size:12.5px;color:var(--ink-soft);line-height:1.6;margin-bottom:14px">Cuando publicas un paquete, tus seguidores reciben una notificación. Envía una alerta de prueba para ver cómo se siente la experiencia.</p>' +
      '<button class="btn btn-amber btn-block" data-action="send-alert">' + icon("bell") + "Enviar alerta a clientes</button>" +
      '<p style="font-size:10.5px;color:var(--ink-mute);margin-top:10px;text-align:center">Disponible en el plan Pro y superiores.</p></div>' +
      "</div></div>" +

      '<div class="card" style="margin-top:20px"><div class="card-head"><div><h2>Pedidos recientes</h2><p>Últimas reservas y recogidas de ' + h(b.name) + "</p></div><a class=\"link-btn\" href=\"#/pedidos\">Ver mis pedidos</a></div>" +
      (rows.length
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>Código</th><th>Producto</th><th>Cant.</th><th>Total</th><th>Estado</th></tr></thead><tbody>' +
          rows
            .map(
              (o) =>
                '<tr><td style="font-weight:700">' + h(o.code) + '</td><td class="t-title">' + h(o.title) + "</td><td>" + o.qty + "</td><td>" + money(o.total) + "</td><td>" + R.statusPill(o.status) + "</td></tr>"
            )
            .join("") +
          "</tbody></table></div>"
        : '<div class="empty-state" style="padding:30px 16px"><div class="big">🧾</div><h3>Sin pedidos todavía</h3><p>Cuando alguien reserve, aparecerá aquí.</p></div>') +
      "</div></div>";

    document.getElementById("app").innerHTML = html;

    const select = document.getElementById("businessSelect");
    if (select) {
      select.addEventListener("change", function () {
        state.ui.selectedBusiness = this.value;
        R.save();
        R.renderRoute();
      });
    }

    const emojiWrap = document.getElementById("emojiOptions");
    const emojiInput = document.getElementById("pubEmoji");
    if (emojiWrap && emojiInput) {
      emojiWrap.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-emoji]");
        if (!btn) return;
        emojiInput.value = btn.dataset.emoji;
        Array.from(emojiWrap.children).forEach((x) => x.classList.toggle("selected", x === btn));
      });
    }
  };

  R.actions["scroll-publish"] = function () {
    const card = document.getElementById("publishCard");
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(function () {
      const title = document.getElementById("pubTitle");
      if (title) title.focus();
    }, 350);
  };

  R.actions["send-alert"] = function () {
    const b = R.biz(state.ui.selectedBusiness);
    if (!b) return;
    const active = state.offers.filter((o) => o.businessId === b.id && o.active && o.remaining > 0);
    const first = active[0];
    R.addNotification({
      icon: b.emoji,
      title: "¡Nuevo paquete en " + b.name + "!",
      body: first
        ? first.title + " por " + money(first.price) + ". Quedan " + first.remaining + " cupos."
        : "Publica un paquete para que tus clientes lo vean aquí.",
      link: "#/mercado",
    });
    R.toast("Alerta enviada", "Tus seguidores recibirán la notificación de inmediato.", "🔔");
  };

  R.actions["toggle-offer"] = async function (el) {
    const o = R.offer(el.dataset.id);
    if (!o) return;
    try {
      const result = await window.REPLATO_API.updateOffer(o.id, { active: !o.active });
      R.renderRoute();
      R.toast(
        result.offer.active ? "Publicación activa" : "Publicación pausada",
        result.offer.title,
        result.offer.active ? "✓" : "⏸"
      );
    } catch (err) {
      R.toast("No se pudo actualizar", err && err.message ? err.message : "Inténtalo de nuevo.", "!");
    }
  };

  R.actions["delete-offer"] = function (el) {
    const o = R.offer(el.dataset.id);
    if (!o) return;
    R.confirmAction({
      title: "¿Eliminar publicación?",
      message: "El paquete dejará de aparecer en el mercado. Los pedidos ya realizados se conservan en el historial.",
      confirmLabel: "Sí, eliminar",
      onConfirm: async function () {
        try {
          await window.REPLATO_API.deleteOffer(o.id);
          R.renderRoute();
          R.toast("Publicación eliminada", o.title, "🗑");
        } catch (err) {
          R.toast("No se pudo eliminar", err && err.message ? err.message : "Inténtalo de nuevo.", "!");
        }
      },
    });
  };

  R.forms.publishForm = async function (form) {
    const b = R.biz(state.ui.selectedBusiness);
    if (!b) return;
    const data = new FormData(form);
    const payload = {
      title: String(data.get("title") || "").trim(),
      contents: String(data.get("contents") || "").trim(),
      original: Number(data.get("original")),
      price: Number(data.get("price")),
      qty: Number(data.get("qty")),
      kg: Number(data.get("kg")),
      from: String(data.get("from") || ""),
      to: String(data.get("to") || ""),
      category: String(data.get("category") || "Panadería"),
      emoji: String(data.get("emoji") || "🥐"),
      surprise: data.get("surprise") === "on",
      desc: String(data.get("desc") || "").trim(),
      businessId: state.ui.selectedBusiness,
    };

    const btn = form.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Publicando…";
    }

    try {
      await window.REPLATO_API.createOffer(payload);
      R.toast("¡Publicación creada!", "Ya está visible en el mercado para todos.", "✓");
      R.renderRoute();
      const card = document.getElementById("publishCard");
      if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      R.toast("No se pudo publicar", err && err.message ? err.message : "Revisa los datos e inténtalo de nuevo.", "!");
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = icon("plus") + "Publicar en el mercado";
      }
    }
  };
})();
