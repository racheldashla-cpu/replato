# REPLATO

**Lo que sobra para unos, es una oportunidad para otros.**

REPLATO es una plataforma web que conecta negocios de comida con excedentes con clientes que buscan paquetes sorpresa a precio reducido y con organizaciones sociales que necesitan alimentos. La aplicación demuestra, en una sola experiencia, el cruce entre **tecnología, impacto social y modelo de negocio** que pide el pitch del curso.

> Demo académica. Todos los datos son ficticios. Fecha de entrega: **01/12/2026**.

**Demo en vivo:** <https://racheldashla-cpu.github.io/replato/> · **Repositorio:** <https://github.com/racheldashla-cpu/replato>

La demo en vivo usa persistencia local del navegador. El backend real PHP + SQLite se ejecuta en local con las instrucciones de la sección 2.

---

## 1. Problema y propuesta

Cada día se desperdician toneladas de comida apta en panaderías, restaurantes, cafeterías y supermercados. Al mismo tiempo, muchas personas buscan comida más económica y organizaciones sociales necesitan abastecer comedores. El excedente no es basura: es una oportunidad mal conectada.

REPLATO resuelve esa desconexión con cuatro ideas:

1. **Marketplace de excedentes**: el negocio publica un paquete sorpresa con precio reducido y una ventana de recogida.
2. **Reserva y QR**: el cliente reserva, recibe un código QR único y el negocio valida la entrega.
3. **Impacto medible**: cada pedido y cada donación suman kilos rescatados, platos equivalentes y CO₂ evitado.
4. **Donaciones comunitarias**: los negocios donan excedentes aptos a organizaciones verificadas con controles de conservación y trazabilidad en cuatro etapas.

### Objetivos del proyecto

- Reducir el desperdicio de alimentos mediante una operación simple para el negocio.
- Dar acceso a comida de calidad a precios bajos.
- Crear un canal verificable de donaciones para organizaciones sociales.
- Demostrar un modelo de negocio sostenible con comisiones y suscripciones.
- Cumplir los requisitos técnicos del brief: módulos, pantallas, roles, CRUD persistente, validaciones, API REST y diseño responsive.

---

## 2. Demo rápida

### Modo recomendado: PHP + SQLite (API real)

Requisitos: PHP 8.0 o superior con `pdo_sqlite` (probado con PHP 8.2.12 de XAMPP).

```powershell
cd "C:\ruta\al\proyecto"
C:\xampp\php\php.exe -S 127.0.0.1:8124 server.php
```

Abre <http://127.0.0.1:8124/>. La base `api/data/replato.sqlite` se crea y se siembra automáticamente la primera vez. Para reiniciar los datos, detén el servidor y borra `api/data/replato.sqlite*`.

### Modo estático: localStorage

Si abres `index.html` con un servidor estático (por ejemplo Live Server o `python -m http.server`), la app funciona igual sin PHP. En ese modo el cliente REST usa un adaptador local con el mismo contrato JSON y los datos persisten en `localStorage`.

```powershell
# ejemplo con Python, si está instalado
python -m http.server 8123
```

> El modo servidor se activa automáticamente en el puerto `8124` o bajo la carpeta `/replato/`. En cualquier otro origen se usa el adaptador local.

### Cuentas demo

Contraseña para todas: **`replato123`**

| Rol | Correo | Qué puede hacer |
|---|---|---|
| Cliente | `cliente@replato.co` | Explorar el mercado, reservar, ver QR, recoger y revisar su impacto |
| Negocio | `negocio@replato.co` | Publicar, pausar y eliminar excedentes; ver pedidos, índice de rescate y alertas |
| Organización | `ong@replato.co` | Ver solicitudes, recibir donaciones y avanzar la trazabilidad |
| Administrador | `admin@replato.co` | Ver el panel, cambiar de negocio y supervisar la operación |

También puedes entrar con los botones de cuenta demo de la pantalla `#/acceder`.

### Atajos para la presentación

| URL | Efecto |
|---|---|
| `?reset=1#/` | Reinicia la demo y abre el inicio |
| `?reset=1&rol=negocio&vista=panel` | Entra como negocio y abre el panel |
| `?reset=1&rol=organizacion&vista=donaciones` | Entra como organización y abre donaciones |
| `?reset=1&rol=cliente&vista=mercado` | Entra como cliente y abre el mercado |

Roles aceptados: `cliente`, `negocio`, `organizacion`, `ong`, `admin`.

---

## 3. Módulos y pantallas

La app tiene **6 módulos funcionales** y **9 pantallas** (el brief pide mínimo 4 y 5).

| # | Módulo | Pantalla / ruta | Funciones principales |
|---|---|---|---|
| 1 | Autenticación y roles | `#/acceder` | Login validado, cuentas demo, sesión persistente, cierre de sesión |
| 2 | Marketplace | `#/mercado` | Búsqueda, filtros por categoría, orden, detalle de oferta, reserva |
| 3 | Reservas y recogida | `#/pedidos` | Tabs activos/recogidos/todos, QR, código de respaldo, cancelar, repetir |
| 4 | Panel del negocio | `#/panel` | CRUD de publicaciones, alertas a clientes, índice de rescate, pedidos recientes |
| 5 | Impacto | `#/impacto` | KPIs, gráficos, impacto personal, reporte CSV |
| 6 | Donaciones | `#/donaciones` | Solicitudes, controles de conservación, trazabilidad en 4 etapas |
| 7 | Planes y negocio | `#/planes` | Comisiones, suscripciones, calculadora de ingresos, pitch |
| 8 | Inicio / pitch | `#/` | Problema, cómo funciona, módulos, innovaciones, elevator pitch |
| 9 | Control de acceso | `#/panel` sin rol | Mensaje de permiso según el rol y acceso a la cuenta correcta |

### Flujo principal del cliente

1. Entra al mercado y filtra por categoría.
2. Abre un paquete y revisa precio, ahorro, contenido y ventana de recogida.
3. Reserva indicando el nombre de quien recoge.
4. Ve el QR en **Mis pedidos**.
5. El negocio simula el escaneo y el pedido pasa a **Recogido**.
6. El impacto personal y global se actualiza.

### Flujo principal del negocio

1. Inicia sesión como negocio.
2. Publica un excedente con título, contenido, precios, cantidad, peso y horario.
3. El paquete aparece de inmediato en el mercado.
4. Puede pausarlo, reactivarlo o eliminarlo.
5. Puede enviar una alerta a clientes.
6. Consulta pedidos recientes e índice de rescate.

### Flujo de donaciones

1. La organización publica una necesidad (datos semilla).
2. Un negocio elige una solicitud y registra la donación.
3. Antes de registrar debe confirmar tres controles: cadena de frío, empaque sellado y fecha vigente.
4. La donación recibe un código `DON-XXXX`.
5. La organización o el negocio avanzan la trazabilidad: Publicada → Aceptada → En camino → Entregada.
6. Al completar la entrega, los kilos se suman al impacto.

---

## 4. Arquitectura

```
Navegador (responsive)
├── index.html                  shell, header, footer, scripts
├── assets/styles.css           design system cream / forest / amber
├── assets/data.js              semilla de la demo (versión 4)
├── assets/core.js              estado, router hash, sesión, componentes, modales
├── assets/config.js            detecta el modo servidor o local
├── assets/api.js               cliente REST + adaptador localStorage
└── assets/view-*.js            una vista por módulo (home, market, orders, panel…)

Servidor PHP 8
├── server.php                  router del servidor embebido (estáticos + /api)
└── api/
    ├── index.php               front controller, CORS y tabla de rutas
    ├── core/                   ApiException, Response, Database, Auth, Router
    ├── models/                 Business, Offer, Order, Donation, Notification, Impact
    ├── controllers/            Auth, Offer, Order, Donation, Impact, Notification
    └── data/
        ├── seed.json           datos iniciales
        └── replato.sqlite      base creada automáticamente (no versionar)
```

### Decisiones técnicas

- **Sin framework de frontend**: HTML semántico, CSS propio y JavaScript vanilla. El brief permite Bootstrap o Laravel, pero se priorizó una interfaz propia, ligera y controlada, con componentes equivalentes (modales, toasts, tabs, validaciones y gráficos SVG/CSS).
- **PHP con MVC**: modelos y controladores separados, front controller y router propio. Es la misma separación de responsabilidades que propone Laravel, sin dependencias externas.
- **SQLite en desarrollo y MySQL/PostgreSQL en producción**: el acceso a datos usa PDO. Cambiar el DSN en `api/core/Database.php` permite migrar a MySQL o PostgreSQL; el esquema está normalizado y usa claves foráneas.
- **Doble persistencia**: el mismo contrato REST se ejecuta contra PHP/SQLite o contra `localStorage`. Esto permite presentar la demo sin instalar nada, sin perder el requisito de API real.
- **Chart.js / SweetAlert2 / Font Awesome**: se reemplazaron por gráficos SVG/CSS, toasts y modales propios e iconos SVG inline. La funcionalidad equivalente está presente y no requiere CDN ni conexión.

---

## 5. API REST

Base en modo PHP: `http://127.0.0.1:8124/api`

Formato de éxito:

```json
{ "ok": true, "offers": [ ] }
```

Formato de error:

```json
{
  "ok": false,
  "error": "Mensaje para el usuario",
  "message": "Mensaje para el usuario",
  "details": null
}
```

### Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/health` | No | Estado, motor de base de datos y conteos |
| POST | `/auth/login` | No | Login; devuelve cuenta pública y token |
| POST | `/auth/logout` | Sí | Invalida el token |
| GET | `/auth/me` | Sí | Cuenta de la sesión actual |
| GET | `/businesses` | No | Negocios aliados |
| GET | `/offers` | No | Ofertas públicas del mercado |
| GET | `/offers/{id}` | No | Detalle de una oferta |
| POST | `/offers` | Negocio/Admin | Crear publicación |
| PATCH | `/offers/{id}` | Dueño/Admin | Pausar o reactivar |
| DELETE | `/offers/{id}` | Dueño/Admin | Eliminar publicación |
| GET | `/orders` | Sí | Pedidos según el rol |
| POST | `/orders` | Cliente/Admin | Crear reserva |
| PATCH | `/orders/{id}` | Dueño/Negocio/Admin | Recoger o cancelar |
| GET | `/donations` | No | Historial de donaciones |
| POST | `/donations` | Negocio/Admin | Registrar donación con conservación |
| PATCH | `/donations/{id}` | Negocio/Organización/Admin | Avanzar etapa |
| GET | `/donation-requests` | No | Solicitudes de organizaciones |
| GET | `/impact/summary` | No | KPIs globales |
| GET | `/notifications` | No | Notificaciones de la demo |

### Ejemplo de login y reserva

```powershell
$body = @{ email = "cliente@replato.co"; password = "replato123" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8124/api/auth/login" `
  -ContentType "application/json; charset=utf-8" -Body $body

$order = @{ offerId = "o2"; qty = 1; name = "Camila Rojas"; method = "Nequi" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8124/api/orders" `
  -Headers @{ Authorization = "Bearer $($login.token)" } `
  -ContentType "application/json; charset=utf-8" -Body $order
```

### Códigos de error usados

| Código | Cuándo |
|---|---|
| `400` | JSON inválido o ruta mal formada |
| `401` | Sin token, token vencido o credenciales incorrectas |
| `403` | El rol no tiene permiso (por ejemplo, un cliente publicando) |
| `404` | Oferta, pedido o donación inexistente |
| `409` | Conflicto de estado (cupos agotados, pedido ya recogido) |
| `422` | Datos inválidos (precio, cantidad, controles de conservación) |

---

## 6. Modelo de datos

| Tabla | Campos principales | Relaciones |
|---|---|---|
| `accounts` | id, role, name, email, password_hash, business_id, org_id | 1→N sesiones, pedidos |
| `sessions` | token, account_id, expires_at | N→1 accounts |
| `businesses` | id, name, category, rating, address, plan, verified | 1→N offers |
| `offers` | id, business_id, title, contents, original_price, price, total, remaining, pickup_*, active, kg | N→1 businesses; 1→N orders |
| `orders` | id, code, offer_id, account_id, qty, total, kg, status, picked_at | N→1 offers/accounts |
| `donation_requests` | id, org, need, kg, pledged, people, deadline, urgent, verified | 1→N donations |
| `donations` | id, code, business_id, request_id, kg, items, conservation, stage | N→1 businesses/requests |
| `notifications` | id, icon, title, body, link, read | — |

La base se crea con `CREATE TABLE IF NOT EXISTS` y se siembra desde `api/data/seed.json`. Las contraseñas se guardan con `password_hash()` y se verifican con `password_verify()`.

---

## 7. Validaciones, permisos y errores

### Validaciones de cliente

- Correo con formato válido y contraseña de mínimo 6 caracteres.
- Título obligatorio (máx. 70), contenido obligatorio, descripción máx. 140.
- Precio normal ≥ 1.000 COP; precio REPLATO ≥ 500 y menor al normal.
- Cantidad entre 1 y 50; peso entre 0,1 y 30 kg; horas de recogida obligatorias.
- Reserva entre 1 y 5 paquetes y nombre de quien recoge (mín. 2 caracteres).
- Donación entre 1 y 100 kg y descripción mínima.
- Los tres controles de conservación son obligatorios.

### Validaciones de servidor

- Revalida rol, propiedad y estado antes de escribir.
- No permite publicar a clientes u organizaciones (`403`).
- No permite modificar pedidos de otra cuenta (`403`).
- No permite reservar si no hay cupos (`409`).
- No permite avanzar una donación ya entregada (`409`).
- No permite precios inconsistentes ni controles incompletos (`422`).

### Matriz de permisos

| Acción | Cliente | Negocio | Organización | Admin |
|---|---:|---:|---:|---:|
| Ver mercado, impacto y donaciones | ✅ | ✅ | ✅ | ✅ |
| Reservar y recoger | ✅ | — | — | ✅ |
| Publicar / pausar / eliminar ofertas | — | ✅ | — | ✅ |
| Registrar donaciones | — | ✅ | — | ✅ |
| Avanzar trazabilidad | — | ✅ | ✅ | ✅ |
| Ver panel del negocio | — | ✅ | — | ✅ |
| Cambiar de negocio en el panel | — | — | — | ✅ |

Cuando un rol no tiene permiso, la interfaz muestra una pantalla de acceso con el rol requerido y un botón para cambiar de cuenta; la API además responde `403`.

---

## 8. Responsive y accesibilidad

- Breakpoints probados en **1440 px (escritorio)**, **785 px (tablet)** y **390 px (móvil)**.
- Navegación principal en escritorio y menú desplegable en móvil.
- Grids que colapsan a una columna, tabs desplazables y modales a pantalla completa en móvil.
- Sin desbordamiento horizontal en las rutas principales.
- HTML semántico, `aria-label`, `aria-expanded`, `aria-invalid`, foco visible, `skip-link`, `role="alert"` en errores y cierre de modales con `Escape`.
- Tipografías con fallback y contraste alto sobre crema, verde bosque y ámbar.

---

## 9. Evidencias

Las capturas están en `docs/evidencias/` (versión completa) y `docs/evidencias/vista/` (recorte de viewport):

- `01-home-desktop.png`, `02-market-desktop.png`, `03-orders-desktop.png`, `04-panel-desktop.png`, `05-impact-desktop.png`, `06-donations-desktop.png`, `07-plans-desktop.png`, `08-auth-desktop.png`, `09-gate-desktop.png`
- `10-home-tablet.png` a `14-auth-tablet.png`
- `15-home-mobile.png` a `23-gate-mobile.png`
- `24-donations-nonprofit-desktop.png`

El documento técnico completo está en **`docs/REPLATO-Documentacion.html`** y su versión PDF en **`docs/REPLATO-Documentacion.pdf`**. Incluye problema, objetivos, arquitectura, modelo de datos, API, matriz de permisos, capturas y mapeo de la rúbrica.

### Pruebas realizadas

| Prueba | Resultado |
|---|---|
| Login válido / inválido | Token de sesión y mensajes de error correctos |
| Reserva con cupo | Pedido creado, cupo descontado, QR generado |
| Recogida con QR | Pedido pasa a `picked` y suma impacto |
| Cancelación | Cupo devuelto y estado `cancelled` |
| CRUD de oferta | Crear, pausar y eliminar reflejados en SQLite |
| Validación de formulario | Cantidad 0 bloqueada por HTML5; API responde `422` |
| Permisos | Cliente recibe `403` al publicar; panel muestra acceso restringido |
| Conflicto | Reserva sin cupo responde `409` |
| Donación | Controles obligatorios, código `DON-XXXX`, etapa 0→1 |
| Rutas | 9 rutas sin errores de consola ni overflow |

---

## 10. Mapeo de la rúbrica

| Criterio | Peso | Cómo se cumple |
|---|---:|---|
| Análisis y diseño | 3 | Problema, objetivos, usuarios, módulos, arquitectura, modelo de datos, diagramas y pitch en el documento y el inicio |
| Funcionalidad | 4 | 6 módulos, 9 pantallas, login con 4 roles, CRUD persistente, reservas, QR, donaciones, impacto, planes y panel |
| Datos y validaciones | 2 | SQLite con 8 tablas, API REST, validaciones cliente/servidor, permisos, códigos 400/401/403/404/409/422 y estados vacíos |
| Exposición | 1 | Elevator pitch integrado, recorrido demo guiado por URL, capturas y documento PDF |

---

## 11. Estructura del repositorio

```
.
├── index.html
├── server.php
├── README.md
├── .gitignore
├── assets/
│   ├── api.js
│   ├── config.js
│   ├── core.js
│   ├── data.js
│   ├── qrcode.js
│   ├── styles.css
│   └── view-*.js
├── api/
│   ├── index.php
│   ├── .htaccess
│   ├── controllers/
│   ├── core/
│   ├── models/
│   └── data/
│       ├── seed.json
│       └── .gitignore
└── docs/
    ├── REPLATO-Documentacion.html
    ├── REPLATO-Documentacion.pdf
    └── evidencias/
```

---

## 12. Publicación en GitHub

El proyecto no depende de `node_modules` ni de Composer. Para subirlo:

```bash
git init
git add .
git commit -m "REPLATO: plataforma web de rescate de alimentos"
git branch -M main
git remote add origin https://github.com/racheldashla-cpu/replato.git
git push -u origin main
```

Antes de publicar, verifica que `api/data/replato.sqlite` no se suba (ya está en `.gitignore`) y que las capturas pesadas sean las definitivas.

---

## 13. Limitaciones de la demo

- Los pagos son simulados; no se integra una pasarela real.
- El escaneo QR se simula con el botón “Simular escaneo en el negocio”.
- Las notificaciones son locales a la demo.
- El correo de recuperación de contraseña muestra las credenciales demo.
- La autenticación usa tokens de sesión simples, adecuados para el alcance académico, no para producción.

---

**REPLATO** · Tecnología · Impacto social · Negocio · Bogotá, Colombia · 2026
