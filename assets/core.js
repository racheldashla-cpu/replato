/* ============================================================
   REPLATO — núcleo de la aplicación
   Utilidades, estado, componentes compartidos y enrutador.
   ============================================================ */
(function () {
  "use strict";

  /* ---------------- Utilidades ---------------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const COP = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });

  const money = (n) => COP.format(Math.round(Number(n) || 0)).replace(/\u00a0/g, " ");
  const h = (value) =>
    String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const sum = (arr, pick) => arr.reduce((acc, item) => acc + Number((pick ? pick(item) : item) || 0), 0);

  function dayFromNow(offset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
  }

  function parseDate(value) {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(value + "T12:00:00");
    return new Date(value);
  }

  function shortDate(value) {
    const d = parseDate(value);
    if (!d || isNaN(d)) return "—";
    return d.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
  }

  function time12(value) {
    if (!value) return "";
    const parts = String(value).split(":");
    const H = Number(parts[0]) || 0;
    const M = Number(parts[1]) || 0;
    const suffix = H >= 12 ? "p. m." : "a. m.";
    const hh = H % 12 || 12;
    return hh + ":" + pad(M) + " " + suffix;
  }

  function timeAgo(value) {
    const d = new Date(value);
    if (isNaN(d)) return "";
    const diff = Math.max(0, Date.now() - d.getTime());
    const min = Math.floor(diff / 60000);
    if (min < 1) return "Ahora";
    if (min < 60) return "Hace " + min + " min";
    const hours = Math.floor(min / 60);
    if (hours < 24) return "Hace " + hours + " h";
    const days = Math.floor(hours / 24);
    if (days === 1) return "Ayer";
    if (days < 7) return "Hace " + days + " días";
    return shortDate(value);
  }

  function pickupLabel(offer) {
    if (!offer) return "Horario por confirmar";
    const today = isoDate(new Date());
    const tomorrow = isoDate(dayFromNow(1));
    let day = shortDate(offer.pickupDate);
    if (offer.pickupDate === today) day = "Hoy";
    else if (offer.pickupDate === tomorrow) day = "Mañana";
    return day + " · " + time12(offer.pickupFrom) + " – " + time12(offer.pickupTo);
  }

  const todayLabel = () =>
    new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });

  const lastDays = (n) => {
    const out = [];
    const names = ["D", "L", "M", "M", "J", "V", "S"];
    for (let i = n - 1; i >= 0; i--) {
      const d = dayFromNow(-i);
      out.push({ key: isoDate(d), label: names[d.getDay()], date: d });
    }
    return out;
  };

  /* ---------------- Iconos ---------------- */

  const PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
    bag: '<path d="M6 8h12l1.2 12.2a1 1 0 0 1-1 1.1H5.8a1 1 0 0 1-1-1.1L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
    qr: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M15 15h2v2h-2zM19 15h2v6h-6v-2M15 21h2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowUp: '<path d="M7 17 17 7M8 7h9v9"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.4 2.4 4.7-5.3"/>',
    leaf: '<path d="M20 4c-9 0-15 4.5-15 11a5 5 0 0 0 5 5c6.5 0 10-6 10-16Z"/><path d="M4 21c1-5 4-8 9-11"/>',
    sparkles: '<path d="M12 3.5 13.8 8l4.5 1.8-4.5 1.7L12 16l-1.8-4.5L5.7 9.8 10.2 8 12 3.5Z"/><path d="M19 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M9 20v-6h6v6"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.3a3 3 0 0 1 0 5.4M17.5 14.2A6.5 6.5 0 0 1 21.5 20"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    play: '<path d="M8 5v14l11-7-11-7Z"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2 5.5"/><path d="M20 5v6h-6"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v3"/><path d="M3 7v10a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-1Z"/><path d="M16 13h.01"/>',
    heart: '<path d="M20.8 5.8a5 5 0 0 0-7.1 0L12 7.5l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.1a5 5 0 0 0 0-7.1Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    bolt: '<path d="m13 2-8 12h6l-1 8 9-13h-6l0-7Z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    utensils: '<path d="M6 3v8a2 2 0 0 0 4 0V3M8 11v10M17 3c-2 1.5-2.5 4-2.5 6.5 0 2 1 3.5 2.5 3.5s2.5-1.5 2.5-3.5C19.5 7 19 4.5 17 3ZM17 13v8"/>',
    recycle: '<path d="m7 19-2-4 2-4M5 15h9l2-4M17 5l-2 4 1 2M15 9l-4 7M9 5h4l2 4"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    lock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a17.4 17.4 0 0 1-3.3 3.7M6.1 6.6A17.9 17.9 0 0 0 2 12s3.5 6 10 6a10 10 0 0 0 4.1-.9"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
  };

  function icon(name, cls) {
    return (
      '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (PATHS[name] || "") +
      "</svg>"
    );
  }

  /* ---------------- Estado ---------------- */

  const KEY = "replato:state:v3";
  const SEED = window.REPLATO_SEED;
  if (!SEED) throw new Error("Faltan los datos de REPLATO.");

  function freshState() {
    return JSON.parse(JSON.stringify(SEED));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === SEED.version) return parsed;
      }
    } catch (err) {
      /* almacenamiento no disponible */
    }
    const fresh = freshState();
    try {
      localStorage.setItem(KEY, JSON.stringify(fresh));
    } catch (err) {}
    return fresh;
  }

  const state = loadState();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      /* modo privado: la demo sigue funcionando en memoria */
    }
  }

  function resetState() {
    const fresh = freshState();
    Object.keys(state).forEach((k) => delete state[k]);
    Object.assign(state, fresh);
    save();
  }

  const biz = (id) => state.businesses.find((b) => b.id === id);
  const offer = (id) => state.offers.find((o) => o.id === id);

  /* ---------------- Cuentas y sesión ---------------- */

  const ROLE_LABELS = {
    client: "Cliente",
    business: "Negocio",
    nonprofit: "Organización",
    admin: "Administrador",
  };

  const ROLE_HOME = {
    client: "#/",
    business: "#/panel",
    nonprofit: "#/donaciones",
    admin: "#/panel",
  };

  function currentAccount() {
    if (!state.auth || !state.auth.accountId) return null;
    return (state.accounts || []).find((a) => a.id === state.auth.accountId) || null;
  }

  function roleLabel(role) {
    return ROLE_LABELS[role] || "Invitado";
  }

  function loginAs(accountId, token) {
    const acct = (state.accounts || []).find((a) => a.id === accountId);
    if (!acct) return null;
    state.auth = { accountId: acct.id };
    // El token solo existe cuando la API PHP está activa.
    if (token) state.auth.token = token;
    if (acct.role === "client") {
      state.profile.name = acct.name;
      state.profile.email = acct.email;
    }
    if (acct.role === "business" && acct.businessId) {
      state.ui.selectedBusiness = acct.businessId;
    }
    save();
    refreshChrome();
    return acct;
  }

  function logout() {
    state.auth = { accountId: null };
    save();
    refreshChrome();
  }

  /* ---------------- Cálculos ---------------- */

  function impactStats() {
    const picked = state.orders.filter((o) => o.status === "picked");
    const delivered = state.donations.filter((d) => d.stage >= 3);
    const kgOrders = sum(picked, (o) => o.kg);
    const kgDon = sum(delivered, (d) => d.kg);
    const kg = +(kgOrders + kgDon).toFixed(1);
    return {
      kg: kg,
      meals: Math.round(kg * 2.4),
      co2: Math.round(kg * 2.5),
      money: sum(picked, (o) => o.total),
      saved: sum(picked, (o) => o.saved),
      orders: picked.length,
      businesses: state.businesses.length,
      donations: delivered.length,
      donationKg: kgDon,
    };
  }

  function myImpact() {
    const mine = state.orders.filter((o) => o.mine);
    const picked = mine.filter((o) => o.status === "picked");
    return {
      orders: picked.length,
      kg: +sum(picked, (o) => o.kg).toFixed(1),
      saved: sum(picked, (o) => o.saved),
      active: mine.filter((o) => o.status === "reserved").length,
    };
  }

  function businessStats(id) {
    const offers = state.offers.filter((o) => o.businessId === id);
    const picked = state.orders.filter((o) => o.businessId === id && o.status === "picked");
    const capacity = sum(offers, (o) => o.total);
    const remaining = sum(offers, (o) => o.remaining);
    const sold = Math.max(0, capacity - remaining);
    return {
      offers: offers,
      orders: picked.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      revenue: sum(picked, (o) => o.total),
      kg: +sum(picked, (o) => o.kg).toFixed(1),
      count: picked.length,
      index: capacity ? Math.min(99, Math.round((sold / capacity) * 100)) : 0,
      active: offers.filter((o) => o.active && o.remaining > 0).length,
      capacity: capacity,
      remaining: remaining,
    };
  }

  function weeklySeries(list, valueFn) {
    const days = lastDays(7);
    return days.map((d) => {
      let value = 0;
      list.forEach((item) => {
        const raw = item.createdAt || item.pickedAt || "";
        if (String(raw).slice(0, 10) === d.key) value += Number(valueFn(item) || 0);
      });
      return { label: d.label, value: +value.toFixed(1), key: d.key };
    });
  }

  function categorySeries() {
    const map = {};
    state.orders
      .filter((o) => o.status === "picked")
      .forEach((o) => {
        const off = offer(o.offerId);
        const cat = off ? off.category : "Otros";
        map[cat] = (map[cat] || 0) + Number(o.kg || 0);
      });
    return Object.keys(map)
      .map((k) => ({ label: k, value: +map[k].toFixed(1) }))
      .sort((a, b) => b.value - a.value);
  }

  /* ---------------- Notificaciones ---------------- */

  function addNotification(data) {
    state.notifications.unshift({
      id: "n" + Date.now() + Math.floor(Math.random() * 90),
      icon: data.icon || "🔔",
      title: data.title || "Novedad en REPLATO",
      body: data.body || "",
      read: false,
      createdAt: new Date().toISOString(),
      link: data.link || "#/mercado",
    });
    state.notifications = state.notifications.slice(0, 18);
    save();
    refreshChrome();
    renderNotifList();
  }

  function renderNotifList() {
    const list = $("#notifList");
    if (!list) return;
    const items = state.notifications.slice(0, 9);
    if (!items.length) {
      list.innerHTML = '<div class="notif-empty">No tienes notificaciones todavía.</div>';
      return;
    }
    list.innerHTML = items
      .map(
        (n) =>
          '<button class="notif-item ' + (n.read ? "" : "unread") + '" data-notif-id="' + n.id + '">' +
          '<span class="notif-ico">' + h(n.icon) + "</span>" +
          '<span class="notif-body"><strong>' + h(n.title) + "</strong><p>" + h(n.body) + "</p>" +
          "<time>" + timeAgo(n.createdAt) + "</time></span></button>"
      )
      .join("");
  }

  function profileMarkup(acct) {
    if (!acct) {
      return '<a class="btn btn-ghost btn-sm login-btn" href="#/acceder">' + icon("user") + "Ingresar</a>";
    }
    return (
      '<button class="profile-btn" data-action="toggle-profile" aria-expanded="false" aria-haspopup="true" aria-label="Mi cuenta">' +
      '<span class="profile-avatar" aria-hidden="true">' + h(acct.emoji) + "</span>" +
      '<span class="profile-meta"><strong>' + h(acct.name) + "</strong><small>" + h(roleLabel(acct.role)) + "</small></span>" +
      icon("chevron", "profile-chevron") +
      "</button>" +
      '<div class="profile-panel" id="profilePanel" hidden>' +
      '<div class="profile-panel-head"><span class="profile-avatar lg" aria-hidden="true">' + h(acct.emoji) + "</span>" +
      "<div><strong>" + h(acct.name) + "</strong><span>" + h(acct.email) + "</span>" +
      '<em class="role-badge ' + h(acct.role) + '">' + h(roleLabel(acct.role)) + "</em></div></div>" +
      (acct.description ? '<p class="profile-desc">' + h(acct.description) + "</p>" : "") +
      '<a class="profile-link" href="' + h(ROLE_HOME[acct.role] || "#/") + '">' + icon("user") + "Ir a mi espacio</a>" +
      '<a class="profile-link" href="#/acceder">' + icon("shield") + "Cambiar de cuenta</a>" +
      '<button class="profile-link danger" data-action="logout">' + icon("logout") + "Cerrar sesión</button>" +
      "</div>"
    );
  }

  function mobileAccountMarkup(acct) {
    if (!acct) {
      return '<a class="btn btn-ghost btn-block" href="#/acceder">' + icon("user") + "Ingresar a mi cuenta</a>";
    }
    return (
      '<div class="mobile-account-head"><span class="profile-avatar" aria-hidden="true">' + h(acct.emoji) + "</span>" +
      '<div><strong>' + h(acct.name) + '</strong><span>' + h(roleLabel(acct.role)) + "</span></div></div>" +
      '<div class="mobile-account-actions"><a class="btn btn-ghost btn-sm" href="#/acceder">Cambiar de cuenta</a>' +
      '<button class="btn btn-ghost btn-sm" data-action="logout">Cerrar sesión</button></div>'
    );
  }

  function refreshChrome(route) {
    const active = route === undefined ? currentRoute() : route;
    const acct = currentAccount();
    $$("[data-nav]").forEach((a) => {
      a.classList.toggle("active", a.dataset.nav === (active || "home"));
    });
    const unread = state.notifications.filter((n) => !n.read).length;
    const notifBadge = $("#notifBadge");
    if (notifBadge) {
      notifBadge.textContent = unread;
      notifBadge.hidden = unread === 0;
    }
    const activeOrders = state.orders.filter((o) => o.mine && o.status === "reserved").length;
    const ordersBadge = $("#ordersBadge");
    if (ordersBadge) {
      ordersBadge.textContent = activeOrders;
      ordersBadge.hidden = activeOrders === 0;
    }
    const slot = $("#profileSlot");
    if (slot) slot.innerHTML = profileMarkup(acct);
    const mobileAccount = $("#mobileAccount");
    if (mobileAccount) mobileAccount.innerHTML = mobileAccountMarkup(acct);
    const titles = {
      "": "REPLATO — Lo que sobra para unos, es una oportunidad para otros",
      mercado: "Mercado de oportunidades · REPLATO",
      pedidos: "Mis pedidos · REPLATO",
      panel: "Panel del negocio · REPLATO",
      impacto: "Impacto y estadísticas · REPLATO",
      donaciones: "Donaciones comunitarias · REPLATO",
      planes: "Planes y comisiones · REPLATO",
      acceder: "Iniciar sesión · REPLATO",
    };
    document.title = titles[active] || titles[""];
  }

  /* ---------------- QR ---------------- */

  function qrSvg(text) {
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(String(text));
      qr.make();
      return qr.createSvgTag({ cellSize: 4, margin: 2 });
    } catch (err) {
      return '<div class="qr-fallback">Código: ' + h(text) + "</div>";
    }
  }

  /* ---------------- Toasts ---------------- */

  function toast(title, message, ico) {
    const stack = $("#toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML =
      '<span class="t-ico">' + h(ico || "✓") + "</span>" +
      "<span><strong>" + h(title) + "</strong>" + (message ? "<p>" + h(message) + "</p>" : "") + "</span>";
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("leaving");
      setTimeout(() => el.remove(), 280);
    }, 4200);
  }

  /* ---------------- Modales ---------------- */

  let lastFocus = null;

  function openModal(opts) {
    const root = $("#modalRoot");
    if (!root) return;
    lastFocus = document.activeElement;
    root.innerHTML =
      '<div class="modal-backdrop" data-close></div>' +
      '<div class="modal ' + (opts.wide ? "wide" : "") + '" role="dialog" aria-modal="true" aria-label="' +
      h(opts.label || opts.title || "Diálogo") + '">' +
      (opts.title
        ? '<div class="modal-head"><div><h2>' + opts.title + "</h2>" +
          (opts.subtitle ? "<p>" + opts.subtitle + "</p>" : "") + "</div>" +
          '<button class="modal-close" data-close aria-label="Cerrar">' + icon("x") + "</button></div>"
        : '<button class="modal-close modal-close-float" data-close aria-label="Cerrar">' + icon("x") + "</button>") +
      '<div class="modal-body">' + (opts.body || "") + "</div>" +
      (opts.foot ? '<div class="modal-foot">' + opts.foot + "</div>" : "") +
      "</div>";
    root.hidden = false;
    document.body.classList.add("modal-open");
    if (opts.onMount) opts.onMount(root.querySelector(".modal"));
    setTimeout(() => {
      const focusable = root.querySelector("input:not([type=hidden]), select, textarea, button:not([data-close])");
      if (focusable) focusable.focus({ preventScroll: true });
    }, 80);
  }

  function closeModal() {
    const root = $("#modalRoot");
    if (!root || root.hidden) return;
    root.hidden = true;
    root.innerHTML = "";
    document.body.classList.remove("modal-open");
    if (lastFocus && lastFocus.isConnected) {
      try { lastFocus.focus({ preventScroll: true }); } catch (err) {}
    }
    lastFocus = null;
  }

  function confirmAction(opts) {
    openModal({
      title: opts.title || "¿Confirmar acción?",
      body: '<p style="font-size:14px;color:var(--ink-soft);line-height:1.6">' + (opts.message || "") + "</p>",
      foot:
        '<button class="btn btn-ghost" data-close>' + (opts.cancelLabel || "Volver") + "</button>" +
        '<button class="btn ' + (opts.danger ? "btn-primary" : "btn-primary") + '" id="confirmActionBtn">' +
        (opts.confirmLabel || "Confirmar") + "</button>",
      onMount: (modal) => {
        const btn = $("#confirmActionBtn", modal);
        btn.addEventListener("click", () => {
          closeModal();
          if (opts.onConfirm) opts.onConfirm();
        });
      },
    });
  }

  /* ---------------- Reveal y contadores ---------------- */

  let revealObserver = null;

  function initReveals() {
    if (revealObserver) revealObserver.disconnect();
    if (!("IntersectionObserver" in window)) {
      $$(".reveal").forEach((el) => el.classList.add("in"));
      return;
    }
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    $$(".reveal:not(.in)").forEach((el) => revealObserver.observe(el));
  }

  function animateCounters() {
    $$("[data-count]").forEach((el) => {
      const target = Number(el.dataset.count) || 0;
      const format = el.dataset.format || "int";
      const duration = 850;
      const start = performance.now();
      function render(v) {
        if (format === "money") el.textContent = money(v);
        else if (format === "dec") el.textContent = (Math.round(v * 10) / 10).toFixed(1);
        else el.textContent = Math.floor(v).toLocaleString("es-CO");
      }
      function tick(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        render(target * eased);
        if (p < 1) requestAnimationFrame(tick);
        else render(target);
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------------- Componentes ---------------- */

  function offerCard(o) {
    const b = biz(o.businessId);
    const soldOut = o.remaining <= 0 || !o.active;
    const off = o.originalPrice > o.price ? Math.round((1 - o.price / o.originalPrice) * 100) : 0;
    const pct = Math.max(4, Math.round((o.remaining / o.total) * 100));
    return (
      '<article class="offer-card ' + (soldOut ? "is-sold" : "") + '" data-action="open-offer" data-id="' + o.id + '" tabindex="0" role="button" aria-label="' + h(o.title) + '">' +
      '<div class="offer-media grad-' + o.gradient + '">' +
      '<div class="offer-badges"><span class="pill dark">' + (o.surprise ? "✨ Sorpresa" : h(o.category)) + "</span>" +
      (off ? '<span class="pill coral">-' + off + "%</span>" : "") + "</div>" +
      '<span class="emoji">' + h(o.emoji) + "</span></div>" +
      '<div class="offer-body">' +
      '<div class="business-row"><span class="business-avatar">' + h(b ? b.emoji : "🏪") + "</span>" +
      "<span>" + h(b ? b.name : "Negocio aliado") + "</span>" +
      (b && b.verified ? icon("checkCircle", "verified") : "") +
      '<span class="rating">' + icon("star") + (b ? b.rating.toFixed(1) : "4.8") + "</span></div>" +
      '<h3 class="offer-title">' + h(o.title) + "</h3>" +
      '<div class="offer-meta">' + icon("clock") + pickupLabel(o) + "</div>" +
      '<div class="offer-price-row"><div class="offer-price"><strong>' + money(o.price) + "</strong>" +
      "<s>" + money(o.originalPrice) + "</s></div></div>" +
      '<div class="offer-foot"><div class="stock-info">' +
      (soldOut
        ? "Agotado por hoy"
        : o.remaining <= 3
          ? "¡Solo quedan <b>" + o.remaining + "</b>!"
          : "Quedan <b>" + o.remaining + "</b> de " + o.total) +
      '<div class="stock-bar"><i style="width:' + pct + '%"></i></div></div>' +
      (soldOut
        ? '<span class="btn btn-ghost btn-sm" style="opacity:.6">Agotado</span>'
        : '<span class="btn btn-primary btn-sm">Reservar</span>') +
      "</div></div></article>"
    );
  }

  function statusPill(status) {
    const label = status === "picked" ? "Recogido" : status === "cancelled" ? "Cancelado" : "Reservado";
    return '<span class="status ' + status + '">' + label + "</span>";
  }

  function statCounter(value, format, suffix) {
    return (
      '<strong><span data-count="' + value + '" data-format="' + (format || "int") + '">0</span>' +
      (suffix ? " " + suffix : "") + "</strong>"
    );
  }

  function barChart(series, unit) {
    const max = Math.max.apply(null, series.map((s) => s.value).concat([1]));
    return (
      '<div class="chart">' +
      series
        .map((s) => {
          const height = Math.max(3, Math.round((s.value / max) * 100));
          return (
            '<div class="chart-col"><div class="chart-bar" style="height:' + height + '%">' +
            '<span class="bar-val">' + s.value + (unit || "") + "</span></div>" +
            "<label>" + s.label + "</label></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  /* ---------------- Pitch ---------------- */

  const PITCH =
    "¿Sabías que mientras muchos negocios terminan el día con alimentos que no lograron vender, otras personas buscan opciones para comprar comida a precios más económicos?\n\n" +
    "El problema no es necesariamente la falta de alimentos, sino la falta de conexión entre quienes tienen excedentes y quienes pueden aprovecharlos.\n\n" +
    "Por eso creamos REPLATO, una plataforma que transforma los alimentos que podrían desperdiciarse en nuevas oportunidades.\n\n" +
    "Con nuestro sistema, panaderías, restaurantes y supermercados pueden publicar sus excedentes, establecer precios especiales y recibir reservas. Los clientes pueden encontrar ofertas, reservar sus paquetes y recogerlos mediante códigos QR.\n\n" +
    "Pero vamos más allá: también medimos el impacto de cada negocio, demostrando cuánto alimento logra recuperarse.\n\n" +
    "REPLATO no solamente ayuda a vender lo que sobra; propone una nueva forma de consumir, ahorrar y cuidar nuestros recursos.\n\n" +
    "REPLATO: lo que sobra para unos, puede ser una oportunidad para otros.";

  function openPitch() {
    openModal({
      title: "Elevator pitch",
      subtitle: "45–60 segundos para enamorar al jurado.",
      wide: true,
      body:
        '<div class="pitch-modal">' +
        PITCH.split("\n\n")
          .map((p) => "<p>" + h(p) + "</p>")
          .join("") +
        '<div class="signature">Equipo REPLATO · Tecnología + impacto social + negocio</div></div>',
      foot:
        '<button class="btn btn-ghost" data-close>Cerrar</button>' +
        '<button class="btn btn-primary" data-action="copy-pitch">' + icon("copy") + "Copiar pitch</button>",
    });
  }

  function copyPitch() {
    const done = () => toast("Pitch copiado", "Pégalo en tus notas o en el chat del jurado.", "📋");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(PITCH).then(done).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = PITCH;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (err) {
        toast("No se pudo copiar", "Selecciona el texto del pitch manualmente.", "!");
      }
      ta.remove();
    }
  }

  /* ---------------- Enrutador ---------------- */

  const api = {
    $, $$, h, money, sum, icon, state, save, resetState,
    biz, offer, impactStats, myImpact, businessStats,
    weeklySeries, categorySeries, lastDays, dayFromNow, isoDate,
    parseDate, shortDate, time12, timeAgo, pickupLabel, todayLabel,
    addNotification, renderNotifList, refreshChrome,
    qrSvg, toast, openModal, closeModal, confirmAction,
    initReveals, animateCounters, offerCard, statusPill, statCounter, barChart,
    PITCH, openPitch, copyPitch,
    currentAccount, roleLabel, loginAs, logout, ROLE_LABELS, ROLE_HOME,
    views: {},
    actions: {},
    forms: {},
    navigate: function (hash) {
      if (!hash) return;
      if (location.hash === hash) renderRoute();
      else location.hash = hash;
    },
    renderRoute: function () { renderRoute(); },
  };
  window.RPL = api;

  function currentRoute() {
    return (location.hash || "#/")
      .replace(/^#\/?/, "")
      .replace(/\/+$/, "")
      .split("?")[0];
  }

  const VIEW_BY_ROUTE = {
    mercado: "market",
    pedidos: "orders",
    impacto: "impact",
    donaciones: "donations",
    planes: "plans",
    acceder: "auth",
  };

  function renderRoute() {
    const route = currentRoute();
    const view = api.views[VIEW_BY_ROUTE[route] || route] || api.views.home;
    if (!view) return;
    closeModal();
    const profilePanel = document.getElementById("profilePanel");
    if (profilePanel) profilePanel.hidden = true;
    view();
    refreshChrome(route);
    window.scrollTo(0, 0);
    initReveals();
    animateCounters();
  }
  api.renderRoute = renderRoute;

  /* ---------------- Eventos globales ---------------- */

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-close]")) {
      closeModal();
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const name = el.dataset.action;
    const fn = api.actions[name];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });

  document.addEventListener("submit", function (e) {
    const fn = api.forms[e.target.id];
    if (!fn) return;
    e.preventDefault();
    fn(e.target, e);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeModal();
      const panel = document.getElementById("notifPanel");
      if (panel) panel.hidden = true;
      const menu = document.getElementById("mobileMenu");
      if (menu) menu.hidden = true;
    }
  });

  /* ---------------- Acciones globales ---------------- */

  api.actions["read-all"] = function () {
    state.notifications.forEach((n) => (n.read = true));
    save();
    refreshChrome();
    renderNotifList();
    toast("Notificaciones al día", "Marcamos todas como leídas.", "✓");
  };

  api.actions["open-pitch"] = openPitch;
  api.actions["copy-pitch"] = copyPitch;

  api.actions["toggle-profile"] = function (el) {
    const panel = document.getElementById("profilePanel");
    if (!panel) return;
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    el.setAttribute("aria-expanded", String(willOpen));
  };

  api.actions["logout"] = function () {
    logout();
    if (location.hash === "#/acceder") renderRoute();
    else location.hash = "#/acceder";
    toast("Sesión cerrada", "Tu cuenta sigue aquí cuando quieras volver.", "👋");
  };

  api.actions["reset-demo"] = function () {
    confirmAction({
      title: "Reiniciar la demo",
      message: "Se borrarán las reservas, publicaciones y donaciones que hayas creado en este navegador. Los datos de ejemplo volverán a su estado inicial.",
      confirmLabel: "Sí, reiniciar",
      onConfirm: function () {
        resetState();
        if (location.hash === "#/") renderRoute();
        else location.hash = "#/";
        toast("Demo reiniciada", "Todo listo para empezar de nuevo.", "↻");
      },
    });
  };

  /* ---------------- Header ---------------- */

  function initChrome() {
    const bell = document.getElementById("bellBtn");
    const panel = document.getElementById("notifPanel");
    const menuBtn = document.getElementById("menuBtn");
    const menu = document.getElementById("mobileMenu");

    if (bell && panel) {
      bell.addEventListener("click", function (e) {
        e.stopPropagation();
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        bell.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) renderNotifList();
      });
      panel.addEventListener("click", function (e) {
        const item = e.target.closest("[data-notif-id]");
        if (!item) return;
        const n = state.notifications.find((x) => x.id === item.dataset.notifId);
        if (!n) return;
        n.read = true;
        save();
        refreshChrome();
        panel.hidden = true;
        bell.setAttribute("aria-expanded", "false");
        if (n.link) api.navigate(n.link);
        else renderNotifList();
      });
    }

    if (menuBtn && menu) {
      menuBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        const willOpen = menu.hidden;
        menu.hidden = !willOpen;
        menuBtn.setAttribute("aria-expanded", String(willOpen));
      });
      menu.addEventListener("click", function (e) {
        if (e.target.closest("a") || e.target.closest("[data-action]")) {
          menu.hidden = true;
          menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    document.addEventListener("click", function (e) {
      if (panel && !panel.hidden && !e.target.closest("#notifPanel") && !e.target.closest("#bellBtn")) {
        panel.hidden = true;
        if (bell) bell.setAttribute("aria-expanded", "false");
      }
      if (menu && !menu.hidden && !e.target.closest("#mobileMenu") && !e.target.closest("#menuBtn")) {
        menu.hidden = true;
        if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
      }
      const profilePanel = document.getElementById("profilePanel");
      if (profilePanel && !profilePanel.hidden && !e.target.closest("#profileSlot")) {
        profilePanel.hidden = true;
        const profileBtn = document.querySelector('[data-action="toggle-profile"]');
        if (profileBtn) profileBtn.setAttribute("aria-expanded", "false");
      }
    });

    const header = document.getElementById("siteHeader");
    const onScroll = function () {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    renderNotifList();
  }

  /* ---------------- Arranque ---------------- */

  /* Parámetros de demo pensados para capturas y presentaciones:
     ?reset=1&rol=negocio&vista=panel
     ?rol=cliente | negocio | organizacion | ong | admin */
  const DEMO_ROLE_ALIASES = {
    cliente: "client",
    client: "client",
    negocio: "business",
    business: "business",
    organizacion: "nonprofit",
    "organización": "nonprofit",
    ong: "nonprofit",
    nonprofit: "nonprofit",
    admin: "admin",
    administrador: "admin",
  };

  function applyDemoParams() {
    try {
      const params = new URLSearchParams(location.search);
      if (params.get("reset") === "1") resetState();
      const role = params.get("rol") || params.get("role");
      if (role) {
        const raw = role.toLowerCase();
        const key = DEMO_ROLE_ALIASES[raw] || raw;
        const acct = (state.accounts || []).find(
          (a) => a.id === role || a.role === key || a.id === "u-" + key
        );
        if (acct) loginAs(acct.id);
      }
      const vista = params.get("vista");
      if (vista && !location.hash) location.hash = "#/" + vista.replace(/^#?\/?/, "");
    } catch (err) {
      /* URL sin parámetros válidos */
    }
  }

  function boot() {
    initChrome();
    applyDemoParams();
    if (!location.hash) location.hash = "#/";
    renderRoute();
    window.addEventListener("hashchange", renderRoute);
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
