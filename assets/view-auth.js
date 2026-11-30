/* REPLATO — inicio de sesión, cuentas demo y roles */
(function () {
  "use strict";
  const R = window.RPL;
  const { state, h, icon } = R;

  function roleIcon(role) {
    if (role === "business") return "store";
    if (role === "nonprofit") return "heart";
    if (role === "admin") return "shield";
    return "user";
  }

  function accountCard(acct) {
    return (
      '<button class="demo-account" data-action="demo-login" data-account="' + h(acct.id) + '">' +
      '<span class="demo-emoji" aria-hidden="true">' + h(acct.emoji) + "</span>" +
      '<span class="demo-info"><strong>' + h(acct.name) + "</strong>" +
      "<small>" + h(R.roleLabel(acct.role)) + " · " + h(acct.email) + "</small></span>" +
      '<span class="demo-arrow" aria-hidden="true">' + icon("arrow") + "</span></button>"
    );
  }

  R.views.auth = function () {
    const acct = R.currentAccount();
    const accounts = state.accounts || [];
    const impact = R.impactStats();

    const session = acct
      ? '<div class="auth-session"><span class="profile-avatar lg" aria-hidden="true">' + h(acct.emoji) + "</span>" +
        "<div><strong>Sesión activa</strong><span>" + h(acct.name) + " · " + h(R.roleLabel(acct.role)) + "</span></div>" +
        '<a class="btn btn-primary btn-sm" href="' + h(R.ROLE_HOME[acct.role] || "#/") + '">Ir a mi espacio</a>' +
        '<button class="btn btn-ghost btn-sm" data-action="logout">Salir</button></div>'
      : "";

    const html =
      '<section class="auth-page"><div class="container auth-grid">' +
      '<aside class="auth-aside">' +
      '<span class="eyebrow">Accede a REPLATO</span>' +
      "<h1>Una cuenta, <em>tres formas de rescatar</em>.</h1>" +
      "<p>Elige cómo quieres participar. Los clientes reservan, los negocios publican y las organizaciones reciben donaciones. Cada rol ve solo lo que necesita.</p>" +
      '<ul class="auth-benefits">' +
      "<li>" + icon("checkCircle") + "<span><strong>Clientes</strong> reservan paquetes y recogen con QR.</span></li>" +
      "<li>" + icon("checkCircle") + "<span><strong>Negocios</strong> publican excedentes y miden su índice de rescate.</span></li>" +
      "<li>" + icon("checkCircle") + "<span><strong>Organizaciones</strong> solicitan donaciones con trazabilidad.</span></li>" +
      "</ul>" +
      '<div class="auth-impact"><div><strong>' + impact.kg + " kg</strong><span>rescatados en la demo</span></div>" +
      "<div><strong>" + impact.businesses + "</strong><span>negocios aliados</span></div>" +
      "<div><strong>" + impact.meals + "</strong><span>platos equivalentes</span></div></div>" +
      '<a class="auth-back" href="#/">' + icon("arrow") + "Volver al inicio</a>" +
      "</aside>" +

      '<div class="auth-card">' +
      '<div class="auth-card-head"><span class="brand-mark" aria-hidden="true">' +
      '<svg viewBox="0 0 48 48" fill="none"><path d="M8 26c0 9.4 7.2 15 16 15s16-5.6 16-15" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M24 22c0-8 6.5-13 13-13 0 8-5 13-13 13Z" fill="#FFB020"/><path d="M24 22c0-5-4-9-9-9 0 5 3.5 9 9 9Z" fill="#D8F27C"/><circle cx="24" cy="27" r="2.6" fill="#D8F27C"/></svg>' +
      '</span><div><h2>Inicia sesión</h2><p>Entra con tu cuenta o usa una cuenta demo.</p></div></div>' +
      session +
      '<form id="loginForm" class="auth-form" autocomplete="on" novalidate>' +
      '<div class="field"><label for="loginEmail">Correo electrónico</label>' +
      '<div class="input-icon">' + icon("mail") +
      '<input id="loginEmail" name="email" type="email" inputmode="email" autocomplete="username" maxlength="90" placeholder="tu@correo.com" aria-describedby="loginError" />' +
      "</div></div>" +
      '<div class="field"><label for="loginPassword">Contraseña</label>' +
      '<div class="input-icon">' + icon("lock") +
      '<input id="loginPassword" name="password" type="password" autocomplete="current-password" maxlength="60" placeholder="Mínimo 6 caracteres" aria-describedby="loginError" />' +
      '<button type="button" class="pwd-toggle" id="togglePassword" aria-label="Mostrar contraseña">' + icon("eye") + "</button>" +
      "</div></div>" +
      '<p class="form-error" id="loginError" role="alert" hidden></p>' +
      '<button class="btn btn-primary btn-block" type="submit" id="loginSubmit">Entrar a REPLATO</button>' +
      '<p class="auth-help">¿Olvidaste tu contraseña? <button type="button" class="link-btn" data-action="forgot-password">Recupérala aquí</button></p>' +
      "</form>" +

      '<div class="auth-divider"><span>o entra con una cuenta demo</span></div>' +
      '<div class="demo-accounts">' + accounts.map(accountCard).join("") + "</div>" +
      '<p class="auth-note">Demo académica. La contraseña de todas las cuentas es <code>replato123</code>. No uses datos reales.</p>' +
      '<p class="auth-legal">Al continuar aceptas que esta es una demostración educativa y que los datos se guardan en este navegador.</p>' +
      "</div></div></section>";

    document.getElementById("app").innerHTML = html;

    const pwd = document.getElementById("loginPassword");
    const toggle = document.getElementById("togglePassword");
    if (pwd && toggle) {
      toggle.addEventListener("click", function () {
        const show = pwd.type === "password";
        pwd.type = show ? "text" : "password";
        toggle.innerHTML = icon(show ? "eyeOff" : "eye");
        toggle.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
      });
    }

    const active = document.querySelectorAll(".demo-account");
    if (acct) {
      active.forEach(function (btn) {
        if (btn.dataset.account === acct.id) btn.classList.add("is-current");
      });
    }
  };

  function showLoginError(message) {
    const box = document.getElementById("loginError");
    const email = document.getElementById("loginEmail");
    const password = document.getElementById("loginPassword");
    if (box) {
      box.textContent = message;
      box.hidden = !message;
    }
    [email, password].forEach(function (input) {
      if (!input) return;
      input.setAttribute("aria-invalid", message ? "true" : "false");
    });
    if (message && email) email.focus();
  }

  function resetSubmit(label) {
    const btn = document.getElementById("loginSubmit");
    if (!btn) return;
    btn.disabled = false;
    btn.textContent = label || "Entrar a REPLATO";
  }

  R.forms.loginForm = async function (form) {
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const submit = document.getElementById("loginSubmit");

    showLoginError("");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return showLoginError("Escribe un correo válido, por ejemplo cliente@replato.co.");
    }
    if (password.length < 6) {
      return showLoginError("La contraseña debe tener al menos 6 caracteres.");
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = "Verificando…";
    }

    try {
      const result = window.REPLATO_API
        ? await window.REPLATO_API.login(email, password)
        : localLogin(email, password);
      const acct = R.loginAs(result.id, result.token);
      if (!acct) throw new Error("No encontramos una cuenta con esos datos.");
      R.toast("¡Hola, " + acct.name + "!", "Entraste como " + R.roleLabel(acct.role) + ".", acct.emoji);
      R.navigate(R.ROLE_HOME[acct.role] || "#/");
    } catch (err) {
      showLoginError(err && err.message ? err.message : "No pudimos iniciar sesión. Inténtalo de nuevo.");
      resetSubmit();
    }
  };

  function localLogin(email, password) {
    const acct = (state.accounts || []).find(function (a) {
      return a.email.toLowerCase() === email.toLowerCase() && a.password === password;
    });
    if (!acct) {
      const error = new Error("Correo o contraseña incorrectos. Usa una cuenta demo si es tu primera vez.");
      error.status = 401;
      throw error;
    }
    return acct;
  }

  R.actions["demo-login"] = function (el) {
    const acct = R.loginAs(el.dataset.account);
    if (!acct) {
      R.toast("Cuenta no disponible", "Reinicia la demo e inténtalo otra vez.", "!");
      return;
    }
    R.toast("Sesión demo iniciada", "Entraste como " + R.roleLabel(acct.role) + ".", acct.emoji);
    R.navigate(R.ROLE_HOME[acct.role] || "#/");
  };

  R.actions["forgot-password"] = function () {
    const acct = (state.accounts || []).find((a) => a.role === "client") || (state.accounts || [])[0];
    R.toast(
      "Modo demo",
      acct ? "Usa " + acct.email + " con la contraseña replato123." : "Usa una cuenta demo para entrar.",
      "🔑"
    );
  };
})();
