/* REPLATO — donaciones comunitarias y trazabilidad */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, money, h, icon } = R;

  const donationsState = { tab: "requests" };
  const STAGES = ["Publicada", "Aceptada", "En camino", "Entregada"];

  function trace(stage) {
    return (
      '<div class="trace">' +
      STAGES.map(
        (label, i) => '<div class="trace-step ' + (i <= stage ? "done" : "") + '">' + label + "</div>"
      ).join("") +
      "</div>"
    );
  }

  R.views.donations = function () {
    const requests = state.requests;
    const donations = state.donations.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const delivered = donations.filter((d) => d.stage >= 3);
    const totalKg = R.sum(delivered, (d) => d.kg);
    const acct = R.currentAccount();
    const canDonate = !!acct && (acct.role === "business" || acct.role === "admin");

    const requestsHTML =
      '<div class="request-grid">' +
      requests
        .map(function (r) {
          const pct = Math.min(100, Math.round((r.pledged / r.kg) * 100));
          const left = Math.max(0, r.kg - r.pledged);
          return (
            '<article class="request-card reveal"><div class="request-top"><span class="request-emoji">' + h(r.emoji) + "</span>" +
            "<div><h3>" + h(r.org) + "</h3><div class=\"need\">Necesita: " + h(r.need) + "</div></div>" +
            (r.urgent ? '<span class="pill coral" style="margin-left:auto">Urgente</span>' : r.verified ? '<span class="pill soft" style="margin-left:auto">✓ Verificada</span>' : "") +
            "</div><p>" + h(r.desc) + "</p>" +
            '<div class="request-meta"><span class="pill soft">👥 ' + r.people + ' personas</span><span class="pill soft">⏳ ' + h(r.deadline) + "</span><span class=\"pill soft\">🌱 " + left + " kg para la meta</span></div>" +
            '<div class="request-progress"><div class="top"><span>' + r.pledged + " kg comprometidos</span><span>" + r.kg + " kg meta</span></div><div class=\"track\"><i style=\"width:" + pct + '%"></i></div></div>' +
            (canDonate
              ? '<button class="btn btn-primary btn-block" data-action="donate" data-id="' + r.id + '">' + icon("heart") + "Donar alimentos</button>"
              : '<div class="pill soft" style="width:100%;justify-content:center;margin-top:auto">' + icon("lock") + " Solo cuentas de negocio pueden donar</div>") +
            "</article>"
          );
        })
        .join("") +
      "</div>";

    const historyHTML = donations.length
      ? donations
          .map(
            (d) =>
              '<div class="donation-record reveal"><div class="record-head"><div><h3>' + h(d.orgName) + "</h3><p>" + h(d.businessName) + " · " + h(d.items) + " · " + R.shortDate(d.createdAt) + '</p></div><span class="code">' + h(d.code) + "</span></div>" +
              trace(d.stage) +
              '<div class="record-foot"><span class="pill soft">🌱 ' + d.kg + " kg</span><span class=\"pill soft\">❄️ Cadena de frío</span><span class=\"pill soft\">📦 Empaque sellado</span><span class=\"pill soft\">📅 Fecha vigente</span>" +
              (d.stage < 3
                ? '<button class="mini-btn" data-action="advance-donation" data-id="' + d.id + '">' + icon("play") + " Simular siguiente etapa</button>"
                : '<span class="status picked">Entrega completa</span>') +
              "</div></div>"
          )
          .join("")
      : '<div class="empty-state" style="grid-column:1/-1"><div class="big">🤝</div><h3>Aún no hay donaciones</h3><p>Cuando entregues alimentos a una organización, verás aquí toda la trazabilidad.</p><button class="btn btn-primary" data-action="tab-donations" data-tab="requests">Ver solicitudes</button></div>';

    const html =
      '<div class="container">' +
      '<div class="page-head"><div class="page-head-row"><div>' +
      '<span class="eyebrow">Donaciones comunitarias</span>' +
      "<h1>Que la comida llegue a <span style=\"background:linear-gradient(transparent 63%,var(--lime) 63%)\">quien la necesita</span>.</h1>" +
      "<p>Un canal especial para organizaciones sociales: solicitan alimentos aptos, los negocios donan y REPLATO deja trazabilidad de cada entrega.</p>" +
      '</div><a class="btn btn-ghost" href="#/panel">' + icon("store") + "Soy un negocio</a></div></div>" +

      '<div class="donation-banner reveal"><div><h2>Donar también es rescatar.</h2><p>Las organizaciones verificadas publican lo que necesitan. El negocio dona excedentes aptos y la plataforma registra conservación, cantidades y estado de la entrega.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><span class="pill" style="background:rgba(255,255,255,.1);color:var(--cream)">' + delivered.length + ' entregas</span><span class="pill" style="background:rgba(255,255,255,.1);color:var(--cream)">' + totalKg + ' kg donados</span><span class="pill" style="background:rgba(255,255,255,.1);color:var(--cream)">' + requests.length + ' organizaciones</span></div></div>' +
      '<div class="donation-steps"><div class="donation-step"><span class="n">1</span> La organización publica su necesidad</div><div class="donation-step"><span class="n">2</span> Un negocio dona alimentos aptos</div><div class="donation-step"><span class="n">3</span> Se registra conservación y trazabilidad</div><div class="donation-step"><span class="n">4</span> La entrega se valida paso a paso</div></div></div>' +

      '<div class="tabs"><button class="tab ' + (donationsState.tab === "requests" ? "active" : "") + '" data-action="tab-donations" data-tab="requests">Solicitudes (' + requests.length + ")</button>" +
      '<button class="tab ' + (donationsState.tab === "history" ? "active" : "") + '" data-action="tab-donations" data-tab="history">Historial (' + donations.length + ")</button></div>" +

      (donationsState.tab === "requests" ? requestsHTML : '<div class="request-grid" style="grid-template-columns:1fr">' + historyHTML + "</div>") +
      "</div>";

    document.getElementById("app").innerHTML = html;
  };

  R.actions["tab-donations"] = function (el) {
    donationsState.tab = el.dataset.tab;
    R.renderRoute();
  };

  R.actions["donate"] = function (el) {
    openDonate(el.dataset.id);
  };

  function openDonate(id) {
    const r = state.requests.find((x) => x.id === id);
    if (!r) return;
    const acct = R.currentAccount();
    if (!acct || (acct.role !== "business" && acct.role !== "admin")) {
      R.toast("Solo cuentas de negocio", "Inicia sesión como negocio para registrar una donación.", "🔒");
      return;
    }
    const donors = acct.role === "business"
      ? state.businesses.filter((b) => b.id === acct.businessId)
      : state.businesses;
    const bizOptions = donors
      .map((b) => '<option value="' + b.id + '">' + h(b.name) + "</option>")
      .join("");
    const left = Math.max(1, r.kg - r.pledged);
    R.openModal({
      title: "Donar a " + h(r.org),
      subtitle: h(r.need) + " · " + r.people + " personas beneficiadas",
      wide: true,
      body:
        '<div class="market-note" style="margin-bottom:16px"><span class="emoji">' + h(r.emoji) + '</span><span>' + h(r.desc) + "</span></div>" +
        '<form id="donateForm" autocomplete="off"><input type="hidden" name="requestId" value="' + r.id + '" />' +
        '<div class="form-row"><div class="field"><label for="donBiz">Negocio que dona</label><select id="donBiz" name="business">' + bizOptions + "</select></div>" +
        '<div class="field"><label for="donKg">Cantidad a donar (kg)</label><input id="donKg" name="kg" type="number" min="1" max="100" step="0.5" value="' + Math.min(10, left) + '" required /></div></div>' +
        '<div class="field" style="margin-top:12px"><label for="donItems">Alimentos que vas a donar</label><input id="donItems" name="items" type="text" maxlength="120" value="' + h(r.need) + '" required /></div>' +
        '<div style="margin-top:16px"><label style="font-size:11.5px;font-weight:700;color:var(--ink-soft);display:block;margin-bottom:6px">Controles de conservación obligatorios</label>' +
        '<div class="conservation">' +
        '<label class="check-item"><input type="checkbox" name="cold" required /> <span>Mantiene cadena de frío o temperatura segura hasta la entrega.</span></label>' +
        '<label class="check-item"><input type="checkbox" name="sealed" required /> <span>El empaque está sellado, limpio e íntegro.</span></label>' +
        '<label class="check-item"><input type="checkbox" name="dated" required /> <span>La fecha de consumo es vigente y verificable.</span></label>' +
        "</div></div>" +
        '<div class="summary"><div class="summary-line"><span>Destino</span><span>' + h(r.org) + "</span></div>" +
        '<div class="summary-line"><span>Meta de la organización</span><span>' + r.kg + " kg</span></div>" +
        '<div class="summary-line"><span>Trazabilidad</span><span>4 etapas verificables</span></div></div>' +
        "</form>",
      foot:
        '<button class="btn btn-ghost" data-close>Cancelar</button>' +
        '<button class="btn btn-primary" type="submit" form="donateForm">' + icon("heart") + "Registrar donación</button>",
    });
  }

  R.forms.donateForm = async function (form) {
    const data = new FormData(form);
    const requestId = String(data.get("requestId"));
    const r = state.requests.find((x) => x.id === requestId);
    const b = R.biz(String(data.get("business")));
    if (!r || !b) return;
    const kg = Number(data.get("kg"));
    const items = String(data.get("items") || "").trim();
    if (!kg || kg <= 0) return R.toast("Cantidad inválida", "Indica cuántos kilogramos vas a donar.", "!");
    if (!items) return R.toast("Falta la descripción", "Cuenta qué alimentos vas a donar.", "!");
    if (!data.get("cold") || !data.get("sealed") || !data.get("dated")) {
      return R.toast("Faltan controles", "Confirma los tres controles de conservación.", "!");
    }

    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;

    try {
      const result = await window.REPLATO_API.createDonation({
        requestId: r.id,
        businessId: b.id,
        kg: kg,
        items: items,
        conservation: { cold: true, sealed: true, dated: true },
      });
      const donation = result.donation;
      if (window.REPLATO_API.mode === "server") {
        R.addNotification({
          icon: "🤝",
          title: "Donación registrada",
          body: b.name + " donó " + kg + " kg a " + r.org + ". Código " + donation.code + ".",
          link: "#/donaciones",
        });
      }
      R.closeModal();
      donationsState.tab = "history";
      R.renderRoute();
      R.toast("¡Donación registrada!", "La trazabilidad ya está activa con el código " + donation.code + ".", "🤝");
      openDonationSuccess(donation);
    } catch (err) {
      if (submit) submit.disabled = false;
      R.toast("No se pudo registrar", err && err.message ? err.message : "Revisa los datos e inténtalo de nuevo.", "!");
    }
  };

  function openDonationSuccess(d) {
    R.openModal({
      title: "Donación registrada",
      subtitle: h(d.orgName) + " · " + h(d.businessName),
      body:
        '<div class="success-box"><div class="success-check">' + icon("check") + "</div>" +
        '<div class="code-chip">' + h(d.code) + "</div>" +
        "<p>Registramos <strong>" + d.kg + " kg</strong> de alimentos con los tres controles de conservación. La organización podrá confirmar la recepción y la entrega quedará trazada.</p>" +
        trace(0) +
        '<p style="font-size:11px;color:var(--ink-mute)">Puedes simular el avance de la entrega desde el historial de donaciones.</p></div>',
      foot:
        '<button class="btn btn-ghost" data-close>Cerrar</button><button class="btn btn-primary" id="goHistory">Ver historial</button>',
      onMount: function () {
        const btn = document.getElementById("goHistory");
        if (btn) btn.addEventListener("click", function () { R.closeModal(); R.renderRoute(); });
      },
    });
  }

  R.actions["advance-donation"] = async function (el) {
    const d = state.donations.find((x) => x.id === el.dataset.id);
    if (!d || d.stage >= 3) return;
    try {
      const result = await window.REPLATO_API.advanceDonation(d.id);
      const updated = result.donation;
      R.renderRoute();
      if (updated.stage === 3) {
        if (window.REPLATO_API.mode === "server") {
          R.addNotification({
            icon: "🌱",
            title: "Donación entregada",
            body: updated.kg + " kg llegaron a " + updated.orgName + ". La trazabilidad está completa.",
            link: "#/impacto",
          });
        }
        R.toast("Entrega completa", updated.kg + " kg donados a " + updated.orgName + ".", "🌱");
      } else {
        R.toast("Estado actualizado", "La donación pasó a: " + STAGES[updated.stage] + ".", "🚚");
      }
    } catch (err) {
      R.toast("No se pudo actualizar", err && err.message ? err.message : "Inténtalo de nuevo.", "!");
    }
  };
})();
