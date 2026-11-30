/* ============================================================
   REPLATO — cliente de API REST
   ------------------------------------------------------------
   El mismo contrato (JSON + códigos HTTP) funciona de dos formas:
   1. Con el backend PHP/SQLite: config.js define apiBase y las
      peticiones usan fetch() contra /api.
   2. Sin backend: un adaptador local mantiene la demo viva sobre
      localStorage, con la misma forma de respuesta y errores.

   Endpoints principales:
     POST   /auth/login          { email, password }
     POST   /auth/logout
     GET    /auth/me
     GET    /offers
     GET    /offers/{id}
     POST   /offers              { title, contents, original, price, qty, ... }
     PATCH  /offers/{id}         { active }
     DELETE /offers/{id}
     GET    /orders
     POST   /orders              { offerId, qty, name, method }
     PATCH  /orders/{id}         { status: picked|cancelled }
     GET    /donations
     POST   /donations           { requestId, businessId, kg, items, conservation }
     PATCH  /donations/{id}      avanza la etapa de trazabilidad
     GET    /donation-requests
     GET    /impact/summary
     GET    /notifications
   ============================================================ */
(function () {
  "use strict";
  const R = window.RPL;
  if (!R) throw new Error("REPLATO_API necesita que core.js cargue primero.");

  class ApiError extends Error {
    constructor(status, message, details) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.details = details || null;
    }
  }

  const CONFIG = window.REPLATO_CONFIG || {};
  const BASE = String(CONFIG.apiBase || "").replace(/\/$/, "");
  const LATENCY = CONFIG.latency == null ? 220 : Number(CONFIG.latency);

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const nowIso = () => new Date().toISOString();

  function publicAccount(acct) {
    return {
      id: acct.id,
      role: acct.role,
      name: acct.name,
      email: acct.email,
      emoji: acct.emoji,
      subtitle: acct.subtitle,
      description: acct.description,
      businessId: acct.businessId || null,
      orgId: acct.orgId || null,
    };
  }

  /* ---------------- Adaptador local (sin backend) ---------------- */

  function localLogin(body) {
    const email = String((body && body.email) || "").trim().toLowerCase();
    const password = String((body && body.password) || "");
    const acct = (R.state.accounts || []).find(
      (a) => a.email.toLowerCase() === email && a.password === password
    );
    if (!acct) {
      throw new ApiError(
        401,
        "Correo o contraseña incorrectos. Usa una cuenta demo si es tu primera vez."
      );
    }
    return { ok: true, account: publicAccount(acct), token: "demo-token-" + acct.id };
  }

  function requireAccount() {
    const acct = R.currentAccount();
    if (!acct) throw new ApiError(401, "Inicia sesión para continuar.");
    return acct;
  }

  function localCreateOrder(body) {
    const acct = requireAccount();
    const offerId = String((body && body.offerId) || "");
    const qty = Math.floor(Number(body && body.qty));
    const name = String((body && body.name) || acct.name || "").trim();
    const method = String((body && body.method) || "Nequi");
    const offer = R.offer(offerId);

    if (!offer) throw new ApiError(404, "El paquete ya no existe.");
    if (!Number.isFinite(qty) || qty < 1 || qty > 5) {
      throw new ApiError(422, "Puedes reservar entre 1 y 5 paquetes.");
    }
    if (!name || name.length < 2) {
      throw new ApiError(422, "Escribe el nombre de quien recogerá el pedido.");
    }
    if (!offer.active || offer.remaining < qty) {
      throw new ApiError(409, "Cupos insuficientes. Alguien acaba de reservar este paquete.");
    }

    const business = R.biz(offer.businessId);
    let code = "RPL-" + Math.floor(1000 + Math.random() * 9000);
    while (R.state.orders.some((x) => x.code === code)) {
      code = "RPL-" + Math.floor(1000 + Math.random() * 9000);
    }

    offer.remaining = Math.max(0, offer.remaining - qty);
    const order = {
      id: "ord" + Date.now(),
      code: code,
      offerId: offer.id,
      businessId: offer.businessId,
      businessName: business ? business.name : "Negocio aliado",
      title: offer.title,
      emoji: offer.emoji,
      qty: qty,
      unitPrice: offer.price,
      originalUnitPrice: offer.originalPrice,
      total: offer.price * qty,
      saved: (offer.originalPrice - offer.price) * qty,
      kg: +(offer.kg * qty).toFixed(1),
      method: method,
      customer: name,
      mine: true,
      status: "reserved",
      createdAt: nowIso(),
      pickedAt: null,
    };
    R.state.orders.unshift(order);
    R.save();
    R.addNotification({
      icon: "✅",
      title: "Reserva confirmada",
      body: order.title + " · " + R.pickupLabel(offer) + ". Tu código es " + order.code + ".",
      link: "#/pedidos",
    });
    R.refreshChrome();
    return { ok: true, order: order, message: "Reserva creada correctamente." };
  }

  function localUpdateOrder(id, body) {
    const acct = requireAccount();
    const status = String((body && body.status) || "");
    if (status !== "picked" && status !== "cancelled") {
      throw new ApiError(422, "Estado no permitido. Usa picked o cancelled.");
    }
    const order = R.state.orders.find((o) => o.id === id);
    if (!order) throw new ApiError(404, "No encontramos ese pedido.");
    const ownsOrder = !!order.mine;
    const ownsBusiness = acct.role === "business" && acct.businessId === order.businessId;
    if (acct.role !== "admin" && !ownsOrder && !ownsBusiness) {
      throw new ApiError(403, "No puedes modificar un pedido de otra cuenta.");
    }
    if (order.status !== "reserved") {
      throw new ApiError(409, "Este pedido ya fue " + (order.status === "picked" ? "recogido" : "cancelado") + ".");
    }

    if (status === "cancelled") {
      order.status = "cancelled";
      const offer = R.offer(order.offerId);
      if (offer) offer.remaining = Math.min(offer.total, offer.remaining + order.qty);
    } else {
      order.status = "picked";
      order.pickedAt = nowIso();
    }
    R.save();
    R.refreshChrome();
    return { ok: true, order: order, message: status === "picked" ? "Pedido recogido." : "Reserva cancelada." };
  }

  function localCreateOffer(body) {
    const acct = requireAccount();
    if (acct.role !== "business" && acct.role !== "admin") {
      throw new ApiError(403, "Solo las cuentas de negocio pueden publicar excedentes.");
    }
    const business = acct.role === "business" ? R.biz(acct.businessId) : R.biz(R.state.ui.selectedBusiness);
    if (!business) throw new ApiError(404, "No encontramos el negocio de esta cuenta.");

    const title = String((body && body.title) || "").trim();
    const contents = String((body && body.contents) || "").trim();
    const original = Number(body && body.original);
    const price = Number(body && body.price);
    const qty = Number(body && body.qty);
    const kg = Number(body && body.kg);
    const from = String((body && body.from) || "");
    const to = String((body && body.to) || "");

    if (title.length < 4) throw new ApiError(422, "Describe el paquete en pocas palabras.");
    if (!contents) throw new ApiError(422, "Cuéntale al cliente qué incluye el paquete.");
    if (!original || original < 1000) throw new ApiError(422, "El precio normal debe ser mayor a $1.000.");
    if (!price || price <= 0) throw new ApiError(422, "Define un precio mayor a cero.");
    if (price >= original) throw new ApiError(422, "El precio REPLATO debe ser menor al precio normal.");
    if (!qty || qty < 1 || qty > 50) throw new ApiError(422, "Publica entre 1 y 50 paquetes.");
    if (!kg || kg <= 0) throw new ApiError(422, "Indica el peso aproximado por paquete.");
    if (!from || !to) throw new ApiError(422, "Define la ventana de recogida.");
    if (to <= from) throw new ApiError(422, "La hora final debe ser posterior a la inicial.");

    const offer = {
      id: "o" + Date.now(),
      businessId: business.id,
      title: title,
      desc: String((body && body.desc) || "").trim() ||
        "Excedente del día publicado por " + business.name + ". Producto en buen estado, disponible solo por la ventana de recogida indicada.",
      contents: contents.split(",").map((x) => x.trim()).filter(Boolean),
      category: String((body && body.category) || "Panadería"),
      emoji: String((body && body.emoji) || "🥐"),
      gradient: business.gradient,
      originalPrice: Math.round(original),
      price: Math.round(price),
      total: Math.round(qty),
      remaining: Math.round(qty),
      pickupDate: R.isoDate(new Date()),
      pickupFrom: from,
      pickupTo: to,
      surprise: !!(body && body.surprise),
      active: true,
      kg: +kg.toFixed(1),
      createdAt: nowIso(),
    };
    R.state.offers.unshift(offer);
    R.save();
    R.addNotification({
      icon: offer.emoji,
      title: "Publicaste un nuevo paquete",
      body: offer.title + " · " + R.money(offer.price) + " · " + offer.remaining + " cupos disponibles.",
      link: "#/mercado",
    });
    R.refreshChrome();
    return { ok: true, offer: offer, message: "Publicación creada correctamente." };
  }

  function localUpdateOffer(id, body) {
    const acct = requireAccount();
    if (acct.role !== "business" && acct.role !== "admin") {
      throw new ApiError(403, "Solo las cuentas de negocio pueden editar publicaciones.");
    }
    const offer = R.offer(id);
    if (!offer) throw new ApiError(404, "No encontramos esa publicación.");
    if (acct.role !== "admin" && offer.businessId !== acct.businessId) {
      throw new ApiError(403, "No puedes modificar una publicación de otro negocio.");
    }
    offer.active = body && typeof body.active === "boolean" ? body.active : !offer.active;
    R.save();
    return { ok: true, offer: offer, message: offer.active ? "Publicación activa." : "Publicación pausada." };
  }

  function localDeleteOffer(id) {
    const acct = requireAccount();
    if (acct.role !== "business" && acct.role !== "admin") {
      throw new ApiError(403, "Solo las cuentas de negocio pueden eliminar publicaciones.");
    }
    const offer = R.offer(id);
    if (!offer) throw new ApiError(404, "No encontramos esa publicación.");
    if (acct.role !== "admin" && offer.businessId !== acct.businessId) {
      throw new ApiError(403, "No puedes eliminar una publicación de otro negocio.");
    }
    R.state.offers = R.state.offers.filter((o) => o.id !== id);
    R.save();
    return { ok: true, message: "Publicación eliminada." };
  }

  function localCreateDonation(body) {
    const acct = requireAccount();
    if (acct.role !== "business" && acct.role !== "admin") {
      throw new ApiError(403, "Solo los negocios pueden registrar donaciones.");
    }
    const requestId = String((body && body.requestId) || "");
    const request = (R.state.requests || []).find((r) => r.id === requestId);
    if (!request) throw new ApiError(404, "La solicitud de donación ya no está disponible.");
    const business = acct.role === "admin"
      ? R.biz((body && body.businessId) || R.state.ui.selectedBusiness)
      : R.biz(acct.businessId);
    if (!business) throw new ApiError(404, "No encontramos el negocio que dona.");
    const kg = Number(body && body.kg);
    const items = String((body && body.items) || "").trim();
    const conservation = (body && body.conservation) || {};
    if (!conservation.cold || !conservation.sealed || !conservation.dated) {
      throw new ApiError(422, "Confirma los tres controles de conservación antes de donar.");
    }
    if (!kg || kg < 1 || kg > 100) throw new ApiError(422, "La donación debe estar entre 1 y 100 kg.");
    if (items.length < 3) throw new ApiError(422, "Describe los alimentos que vas a donar.");

    let code = "DON-" + Math.floor(1000 + Math.random() * 9000);
    while (R.state.donations.some((d) => d.code === code)) {
      code = "DON-" + Math.floor(1000 + Math.random() * 9000);
    }
    const donation = {
      id: "d" + Date.now(),
      code: code,
      orgId: request.id,
      orgName: request.org,
      businessId: business.id,
      businessName: business.name,
      items: items,
      kg: kg,
      stage: 0,
      conservation: { cold: true, sealed: true, dated: true },
      createdAt: nowIso(),
    };
    R.state.donations.push(donation);
    request.pledged = Math.min(request.kg, request.pledged + kg);
    R.save();
    R.addNotification({
      icon: "🤝",
      title: "Donación registrada",
      body: business.name + " donó " + kg + " kg a " + request.org + ". Código " + code + ".",
      link: "#/donaciones",
    });
    return { ok: true, donation: donation, message: "Donación registrada con trazabilidad." };
  }

  function localAdvanceDonation(id) {
    const acct = requireAccount();
    if (["business", "admin", "nonprofit"].indexOf(acct.role) === -1) {
      throw new ApiError(403, "Tu rol no puede actualizar entregas.");
    }
    const donation = (R.state.donations || []).find((d) => d.id === id);
    if (!donation) throw new ApiError(404, "No encontramos esa donación.");
    if (donation.stage >= 3) throw new ApiError(409, "La entrega ya está completa.");
    donation.stage += 1;
    R.save();
    if (donation.stage === 3) {
      R.addNotification({
        icon: "📦",
        title: "Donación entregada",
        body: donation.kg + " kg llegaron a " + donation.orgName + ". La trazabilidad está completa.",
        link: "#/impacto",
      });
    }
    return { ok: true, donation: donation, message: "Etapa de la donación actualizada." };
  }

  function localImpact() {
    const stats = R.impactStats();
    return {
      kg: stats.kg,
      meals: stats.meals,
      co2: stats.co2,
      water: Math.round(stats.kg * 1.8),
      orders: R.state.orders.filter((o) => o.status !== "cancelled").length,
      saved: stats.saved,
      donationsKg: R.sum(R.state.donations.filter((d) => d.stage >= 3), (d) => d.kg),
      donations: R.state.donations.length,
      deliveredDonations: R.state.donations.filter((d) => d.stage >= 3).length,
      businesses: R.state.businesses.length,
      activeOffers: R.state.offers.filter((o) => o.active && o.remaining > 0).length,
    };
  }

  async function localRequest(method, path, body) {
    await wait(LATENCY);
    if (method === "POST" && path === "/auth/login") return localLogin(body);
    if (method === "POST" && path === "/auth/logout") return { ok: true, message: "Sesión cerrada." };
    if (method === "GET" && path === "/auth/me") {
      return { ok: true, account: publicAccount(requireAccount()) };
    }
    if (method === "GET" && path === "/offers") {
      return { ok: true, offers: R.state.offers.filter((o) => o.active && o.remaining > 0) };
    }
    if (method === "POST" && path === "/offers") return localCreateOffer(body);
    if (method === "GET" && path === "/orders") {
      const acct = requireAccount();
      return { ok: true, orders: R.state.orders.filter((o) => o.mine && o.customer === acct.name) };
    }
    if (method === "POST" && path === "/orders") return localCreateOrder(body);
    if (method === "GET" && path === "/donations") return { ok: true, donations: R.state.donations };
    if (method === "POST" && path === "/donations") return localCreateDonation(body);
    if (method === "GET" && path === "/donation-requests") return { ok: true, requests: R.state.requests };
    if (method === "GET" && path === "/impact/summary") return { ok: true, impact: localImpact() };
    if (method === "GET" && path === "/notifications") return { ok: true, notifications: R.state.notifications };

    let m = path.match(/^\/offers\/([^/]+)$/);
    if (m && method === "GET") {
      const offer = R.offer(decodeURIComponent(m[1]));
      if (!offer) throw new ApiError(404, "El paquete no existe.");
      return { ok: true, offer: offer, business: R.biz(offer.businessId) };
    }
    if (m && method === "PATCH") return localUpdateOffer(decodeURIComponent(m[1]), body);
    if (m && method === "DELETE") return localDeleteOffer(decodeURIComponent(m[1]));

    m = path.match(/^\/orders\/([^/]+)$/);
    if (m && method === "PATCH") return localUpdateOrder(decodeURIComponent(m[1]), body);

    m = path.match(/^\/donations\/([^/]+)$/);
    if (m && method === "PATCH") return localAdvanceDonation(decodeURIComponent(m[1]));

    throw new ApiError(404, "Endpoint no encontrado: " + method + " " + path);
  }

  /* ---------------- Espejo local de respuestas del servidor ---------------- */

  function mirrorOrder(order) {
    if (!order || !order.id) return;
    const previous = R.state.orders.find((o) => o.id === order.id);
    if (!previous) {
      const offer = R.offer(order.offerId);
      if (offer) offer.remaining = Math.max(0, offer.remaining - Number(order.qty || 0));
      R.state.orders.unshift(order);
    } else {
      if (previous.status === "reserved" && order.status === "cancelled") {
        const offer = R.offer(order.offerId);
        if (offer) offer.remaining = Math.min(offer.total, offer.remaining + Number(order.qty || 0));
      }
      Object.assign(previous, order);
    }
    R.save();
    R.refreshChrome();
  }

  function mirrorOffer(offer) {
    if (!offer || !offer.id) return;
    const index = R.state.offers.findIndex((o) => o.id === offer.id);
    if (index === -1) R.state.offers.unshift(offer);
    else Object.assign(R.state.offers[index], offer);
    R.save();
    R.refreshChrome();
  }

  function mirrorDonation(donation) {
    if (!donation || !donation.id) return;
    const previous = R.state.donations.find((d) => d.id === donation.id);
    if (!previous) {
      const request = (R.state.requests || []).find((r) => r.id === donation.orgId);
      if (request) request.pledged = Math.min(request.kg, request.pledged + Number(donation.kg || 0));
      R.state.donations.push(donation);
    } else {
      Object.assign(previous, donation);
    }
    R.save();
    R.refreshChrome();
  }

  /* ---------------- Transporte HTTP ---------------- */

  /* La demo puede abrir con una cuenta ya seleccionada (u-client por defecto).
     En modo PHP esa sesión aún no tiene token, así que la autenticamos una vez
     con las credenciales demo para que la UI y la API hablen del mismo usuario. */
  async function ensureDemoToken() {
    if (!BASE) return;
    const acct = R.currentAccount && R.currentAccount();
    if (!acct || !acct.password) return;
    if (R.state.auth && R.state.auth.token) return;
    try {
      const res = await fetch(BASE + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: acct.email, password: acct.password }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.token) {
        R.state.auth.token = data.token;
        R.save();
      }
    } catch (err) {
      /* Sin red: dispatch caerá al adaptador local. */
    }
  }

  async function httpRequest(method, path, body) {
    if (path !== "/auth/login") await ensureDemoToken();
    const token = R.state.auth && R.state.auth.token;
    const res = await fetch(BASE + path, {
      method: method,
      headers: Object.assign(
        { "Content-Type": "application/json", Accept: "application/json" },
        token ? { Authorization: "Bearer " + token } : {}
      ),
      body: body == null ? undefined : JSON.stringify(body),
    });
    let data = null;
    try {
      data = await res.json();
    } catch (err) {
      data = null;
    }
    if (!res.ok) {
      throw new ApiError(
        res.status,
        (data && (data.error || data.message)) || "Error " + res.status + " del servidor.",
        data
      );
    }
    return data;
  }

  async function dispatch(method, path, body) {
    if (BASE) {
      try {
        return { data: await httpRequest(method, path, body), source: "server" };
      } catch (err) {
        /* Si el servidor respondió con un error de negocio, lo respetamos.
           Si fue un fallo de red, seguimos con el adaptador local. */
        if (err instanceof ApiError) throw err;
        if (CONFIG.strictApi) throw err;
      }
    }
    return { data: await localRequest(method, path, body), source: "local" };
  }

  async function request(method, path, body) {
    const result = await dispatch(method, path, body);
    return result.data;
  }

  const API = {
    ApiError,
    mode: BASE ? "server" : "local",
    request: request,
    get: (path) => request("GET", path),
    post: (path, body) => request("POST", path, body),
    patch: (path, body) => request("PATCH", path, body),
    delete: (path) => request("DELETE", path),

    login: async (email, password) => {
      const result = await dispatch("POST", "/auth/login", { email: email, password: password });
      const data = result.data;
      return Object.assign({}, data.account, {
        token: result.source === "server" ? data.token || null : null,
      });
    },
    logout: () => request("POST", "/auth/logout").catch(() => ({ ok: true })),
    me: () => request("GET", "/auth/me"),
    listOffers: () => request("GET", "/offers"),
    getOffer: (id) => request("GET", "/offers/" + encodeURIComponent(id)),
    createOffer: async (payload) => {
      const result = await dispatch("POST", "/offers", payload);
      if (result.source === "server") mirrorOffer(result.data.offer);
      return result.data;
    },
    updateOffer: async (id, payload) => {
      const result = await dispatch("PATCH", "/offers/" + encodeURIComponent(id), payload);
      if (result.source === "server") mirrorOffer(result.data.offer);
      return result.data;
    },
    deleteOffer: async (id) => {
      const result = await dispatch("DELETE", "/offers/" + encodeURIComponent(id));
      if (result.source === "server") {
        R.state.offers = R.state.offers.filter((o) => o.id !== id);
        R.save();
      }
      return result.data;
    },
    listOrders: () => request("GET", "/orders"),
    createOrder: async (payload) => {
      const result = await dispatch("POST", "/orders", payload);
      if (result.source === "server") mirrorOrder(result.data.order);
      return result.data;
    },
    updateOrder: async (id, status) => {
      const result = await dispatch("PATCH", "/orders/" + encodeURIComponent(id), { status: status });
      if (result.source === "server") mirrorOrder(result.data.order);
      return result.data;
    },
    listDonations: () => request("GET", "/donations"),
    listRequests: () => request("GET", "/donation-requests"),
    createDonation: async (payload) => {
      const result = await dispatch("POST", "/donations", payload);
      if (result.source === "server") mirrorDonation(result.data.donation);
      return result.data;
    },
    advanceDonation: async (id) => {
      const result = await dispatch("PATCH", "/donations/" + encodeURIComponent(id), {});
      if (result.source === "server") mirrorDonation(result.data.donation);
      return result.data;
    },
    impact: () => request("GET", "/impact/summary"),
    notifications: () => request("GET", "/notifications"),
  };

  window.REPLATO_API = API;
})();
