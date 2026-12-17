# Prototipo Catálogo Taca-Tacas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir el prototipo inicial en HTML, CSS y JavaScript puro (sin dependencias) de un catálogo web mobile-first para cotizar taca-tacas por WhatsApp y Facebook, con datos en JSON local, pruebas automatizadas y despliegue automático en GitHub Pages vía GitHub Actions, listo para migrar a Astro en la Etapa 2.

**Architecture:** Frontend estático (`index.html`, `css/theme.css`, `css/styles.css`, `js/app.js`) que consume lógica pura en módulos ES (`js/catalog.js`) y datos centralizados (`data/site.json`, `data/products.json`) junto a imágenes placeholder SVG locales. Las pruebas corren con el runner nativo de Node.js (`node --test`) y actúan como compuerta obligatoria antes del despliegue automático en `.github/workflows/deploy.yml`.

**Tech Stack:** HTML5 (`<dialog>` nativo), CSS3 (variables en `:root`), Vanilla JavaScript (ES Modules), JSON, SVG placeholders, Node.js test runner (`node --test`), GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-16-catalogo-taca-tacas-design.md`

## Global Constraints

- Hosting \$0/mes en GitHub Pages; 100% archivos estáticos, cero dependencias npm en runtime ni build.
- Idioma de interfaz, datos de ejemplo y documentación: español (Chile), moneda CLP.
- Datos centralizados en `data/site.json` y `data/products.json` con el esquema exacto del diseño para futura migración a Astro.
- Rutas relativas (`./data/...`, `images/...`, `./css/...`, `./js/...`) para que funcione correctamente bajo subruta de GitHub Pages (`https://<usuario>.github.io/<repo>/`).
- Mobile-first: 1 columna en móvil, 2 en tablet y 3 en escritorio.

## Review Focus

1. **Rutas rotas en GitHub Pages bajo subruta (`/repo/`):** Si `images` o `fetch` usan rutas absolutas que empiezan con `/`, fallan al publicar en subruta; todas las rutas en `products.json`, `index.html` y `js/app.js` deben ser relativas. *(Cubierto en Tarea 1)*
2. **Búsqueda con tildes, mayúsculas o espacios extra:** Buscar `"  clasico  "` debe encontrar `"Taca-Taca Clásico Familiar"`, y `"ninos"` debe coincidir con `"niños"`. *(Cubierto en Tarea 2)*
3. **Precio opcional en todos sus formatos:** `price: 289990` → `"$289.990"`, `price: "Desde $249.990"` → `"Desde $249.990"`, `price: null`, `""` o `undefined` → `"Cotizar"`. *(Cubierto en Tarea 2)*
4. **Productos no disponibles (`available: false`) y escalado automático de categorías:** Productos con `available: false` no deben mostrarse ni generar categorías/etiquetas fantasma; la fila de categorías solo aparece cuando hay 2 o más categorías disponibles. *(Cubierto en Tarea 2)*
5. **Caracteres especiales en WhatsApp y prevención de XSS:** Nombres con tildes, `&`, `#` o `/` deben codificarse con `encodeURIComponent` en `https://wa.me/...`, y el DOM debe poblarse con `textContent` (sin inyectar datos crudos en `innerHTML`). *(Cubierto en Tarea 2 y verificado en Tarea 3)*

---

## Mapa de Archivos

- `data/site.json` — Configuración de marca, WhatsApp, Facebook, ubicación y pie de página.
- `data/products.json` — Arreglo de 6 modelos de taca-tacas de ejemplo con precios mixtos (número, texto y `null`).
- `images/products/*.svg` — Placeholders SVG locales (6 principales + vistas secundarias para demostrar galería en modal).
- `js/catalog.js` — Lógica pura del catálogo (normalización, formato de precio, enlaces WhatsApp, filtros y categorías).
- `css/theme.css` — Variables CSS (`:root`) para cambiar colores, tipografía y radios del cliente en un solo lugar.
- `css/styles.css` — Estilos mobile-first de encabezado, buscador, chips, grilla responsiva, modal `<dialog>` y botón flotante.
- `index.html` — Estructura HTML semántica del catálogo único y modal `<dialog>`.
- `js/app.js` — Carga de JSON, renderizado seguro del DOM, eventos de búsqueda/filtros y manejo del modal.
- `tests/data.test.mjs` — Validación de esquema, rutas relativas y existencia física de imágenes.
- `tests/catalog.test.mjs` — Pruebas unitarias de todas las funciones de `js/catalog.js`.
- `.github/workflows/deploy.yml` — Pipeline CI/CD en GitHub Actions (pruebas + despliegue a GitHub Pages).
- `.gitignore` — Exclusiones básicas del repositorio.
- `README.md` — Guía en español para editar datos, previsualizar, desplegar en GitHub Pages y migrar a Astro.

---

### Task 1: Inicialización Git, datos de ejemplo y placeholders SVG

**Files:**
- Create: `.gitignore`
- Create: `data/site.json`
- Create: `data/products.json`
- Create: `images/products/taca-clasico.svg`, `images/products/taca-clasico-2.svg`, `images/products/taca-comercial.svg`, `images/products/taca-comercial-2.svg`, `images/products/taca-fichero.svg`, `images/products/taca-corporativo.svg`, `images/products/taca-compacto.svg`, `images/products/taca-premium.svg`
- Test: `tests/data.test.mjs`

**Interfaces:**
- Consumes: Ninguna.
- Produces:
  - `data/site.json` con `{ brandName, tagline, whatsappNumber, whatsappGeneralMessage, facebookUrl, location, footerNote }`
  - `data/products.json` con arreglo de 6 objetos `{ id, name, category, tags, price, shortSpecs, description, dimensions, materials, images, badge, available }`

- [ ] **Step 1: Inicializar repositorio Git (si no existe `.git`) y crear `.gitignore`**

Ejecutar `git init -b main` si aún no es repo Git, y crear `.gitignore` ignorando `.DS_Store`, `Thumbs.db`, `node_modules/`, `.astro/`, `dist/`.

- [ ] **Step 2: Escribir la prueba que falla (`tests/data.test.mjs`)**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

test('site.json tiene los campos requeridos y whatsappNumber válido', () => {
  const site = JSON.parse(fs.readFileSync(path.join(root, 'data/site.json'), 'utf8'));
  for (const key of ['brandName', 'tagline', 'whatsappNumber', 'whatsappGeneralMessage', 'facebookUrl', 'location', 'footerNote']) {
    assert.equal(typeof site[key], 'string');
    assert.ok(site[key].trim().length > 0, `Falta valor en site.${key}`);
  }
  assert.match(site.whatsappNumber, /^\d{8,15}$/);
  assert.match(site.facebookUrl, /^https?:\/\//);
});

test('products.json contiene 6 modelos válidos con rutas relativas e imágenes existentes', () => {
  const products = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8'));
  assert.ok(Array.isArray(products) && products.length >= 6);

  const ids = new Set();
  for (const p of products) {
    assert.equal(typeof p.id, 'string');
    assert.ok(!ids.has(p.id), `ID duplicado: ${p.id}`);
    ids.add(p.id);
    assert.equal(typeof p.name, 'string');
    assert.equal(typeof p.category, 'string');
    assert.ok(Array.isArray(p.tags) && p.tags.length > 0);
    assert.ok(p.price === null || typeof p.price === 'number' || typeof p.price === 'string');
    assert.ok(Array.isArray(p.shortSpecs) && p.shortSpecs.length >= 2);
    assert.equal(typeof p.description, 'string');
    assert.equal(typeof p.dimensions, 'string');
    assert.equal(typeof p.materials, 'string');
    assert.ok(Array.isArray(p.images) && p.images.length >= 1);
    assert.equal(typeof p.available, 'boolean');

    for (const imgPath of p.images) {
      assert.ok(!imgPath.startsWith('/'), `Ruta de imagen debe ser relativa para GitHub Pages: ${imgPath}`);
      assert.ok(fs.existsSync(path.join(root, imgPath)), `No existe la imagen: ${imgPath}`);
    }
  }
});
```

- [ ] **Step 3: Ejecutar la prueba para verificar que falla**

Run: `node --test tests/data.test.mjs`
Expected: FAIL (`ENOENT: no such file or directory ... data/site.json`).

- [ ] **Step 4: Crear `data/site.json`, `data/products.json` y los placeholders SVG en `images/products/`**

- `data/site.json`: Datos de ejemplo chilenos (ej. `"Taller Taca-Taca Chile"`, `"56912345678"`, `"https://www.facebook.com/tucatatalogo"`, `"Santiago, Chile"`).
- `data/products.json`: 6 modelos de taca-tacas en categoría `"Taca-Tacas"` con etiquetas (`"Hogar"`, `"Comercial / Bar"`, `"Personalizable"`, `"Infantil / Compacto"`), mezclando precios numéricos (`289990`, `395000`), precios en texto (`"Desde $249.990"`, `"Desde $480.000"`) y `null` (`"Cotizar"`). Al menos 2 modelos con 2 imágenes (`images/products/...-2.svg`) para probar la galería de miniaturas.
- Imágenes SVG `4:3` (`viewBox="0 0 800 600"`) limpias y estilizadas (cancha de taca-taca minimalista con nombre del modelo y etiqueta `"Foto de referencia"`).

- [ ] **Step 5: Ejecutar `tests/data.test.mjs` para verificar que pasa**

Run: `node --test tests/data.test.mjs`
Expected: PASS (2 tests passing).

- [ ] **Step 6: Commit**

```bash
git add .gitignore data/ images/ tests/data.test.mjs
git commit -m "feat: add initial catalog data and SVG placeholders"
```

---

### Task 2: Módulo puro de lógica del catálogo (`js/catalog.js`)

**Files:**
- Create: `js/catalog.js`
- Test: `tests/catalog.test.mjs`

**Interfaces:**
- Consumes: Objetos con el esquema de `data/products.json` y `data/site.json`.
- Produces (exports en `js/catalog.js`):
  - `normalizeText(text: string): string`
  - `formatPrice(price: number | string | null | undefined): string`
  - `buildWhatsAppUrl(phoneNumber: string, message: string): string`
  - `buildProductWhatsAppMessage(productName: string): string`
  - `getAvailableProducts(products: Product[]): Product[]`
  - `getCategories(products: Product[]): string[]`
  - `shouldShowCategoryFilter(products: Product[]): boolean`
  - `getTags(products: Product[], selectedCategory?: string): string[]`
  - `filterProducts(products: Product[], options: { query?: string, tag?: string, category?: string }): Product[]`

- [ ] **Step 1: Escribir las pruebas unitarias que fallan (`tests/catalog.test.mjs`)**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeText,
  formatPrice,
  buildWhatsAppUrl,
  buildProductWhatsAppMessage,
  getAvailableProducts,
  getCategories,
  shouldShowCategoryFilter,
  getTags,
  filterProducts
} from '../js/catalog.js';

const sampleProducts = [
  {
    id: 'clasico',
    name: 'Taca-Taca Clásico Familiar',
    category: 'Taca-Tacas',
    tags: ['Hogar', 'Familiar'],
    price: 289990,
    shortSpecs: ['Pino cepillado', '1.40 m'],
    description: 'Ideal para niños y adultos',
    available: true
  },
  {
    id: 'bar-pro',
    name: 'Taca-Taca Pro Bar & Café',
    category: 'Taca-Tacas',
    tags: ['Comercial / Bar'],
    price: 'Desde $480.000',
    shortSpecs: ['Reforzado', 'Fichero'],
    description: 'Uso intensivo',
    available: true
  },
  {
    id: 'a-pedido',
    name: 'Taca-Taca Corporativo #1 & Eventos',
    category: 'Taca-Tacas',
    tags: ['Personalizable'],
    price: null,
    shortSpecs: ['Logo propio'],
    description: 'A medida',
    available: true
  },
  {
    id: 'oculto',
    name: 'Mesa Ping Pong Oculta',
    category: 'Mesas de Juego',
    tags: ['Exterior'],
    price: 350000,
    shortSpecs: ['Plegable'],
    description: 'No disponible aún',
    available: false
  }
];

test('normalizeText elimina tildes, mayúsculas y espacios extra', () => {
  assert.equal(normalizeText('  Clásico NIÑOS  '), 'clasico ninos');
});

test('formatPrice formatea CLP numérico, conserva texto y usa Cotizar para null/vacío', () => {
  assert.equal(formatPrice(289990), '$289.990');
  assert.equal(formatPrice('Desde $249.990'), 'Desde $249.990');
  assert.equal(formatPrice(null), 'Cotizar');
  assert.equal(formatPrice('   '), 'Cotizar');
  assert.equal(formatPrice(undefined), 'Cotizar');
});

test('buildWhatsAppUrl codifica caracteres especiales y genera mensaje por producto', () => {
  const msg = buildProductWhatsAppMessage('Taca-Taca Corporativo #1 & Eventos');
  const url = buildWhatsAppUrl('+56 9 1234-5678', msg);
  assert.ok(url.startsWith('https://wa.me/56912345678?text='));
  assert.ok(url.includes(encodeURIComponent('Taca-Taca Corporativo #1 & Eventos')));
});

test('getAvailableProducts, getCategories y shouldShowCategoryFilter ignoran available: false', () => {
  const avail = getAvailableProducts(sampleProducts);
  assert.equal(avail.length, 3);
  assert.deepEqual(getCategories(sampleProducts), ['Taca-Tacas']);
  assert.equal(shouldShowCategoryFilter(sampleProducts), false);

  const twoCats = [...sampleProducts, { ...sampleProducts[3], id: 'ping-2', available: true }];
  assert.deepEqual(getCategories(twoCats), ['Taca-Tacas', 'Mesas de Juego']);
  assert.equal(shouldShowCategoryFilter(twoCats), true);
});

test('getTags devuelve etiquetas únicas de productos disponibles', () => {
  assert.deepEqual(getTags(sampleProducts), ['Hogar', 'Familiar', 'Comercial / Bar', 'Personalizable']);
});

test('filterProducts filtra por búsqueda sin tildes, etiqueta y categoría', () => {
  assert.equal(filterProducts(sampleProducts, { query: '  clasico  ' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { query: 'ninos' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { tag: 'Comercial / Bar' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { query: 'bar', tag: 'Hogar' }).length, 0);
});
```

- [ ] **Step 2: Ejecutar la prueba para verificar que falla**

Run: `node --test tests/catalog.test.mjs`
Expected: FAIL (`Cannot find module '../js/catalog.js'`).

- [ ] **Step 3: Implementar `js/catalog.js`**

Implementar las 9 funciones puras exportadas:
- `normalizeText`: `String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()`
- `formatPrice`: si `typeof price === 'number' && Number.isFinite(price)` formatea con `Intl.NumberFormat('es-CL')` prefijado con `$`; si es string no vacío retorna `price.trim()`; si no retorna `'Cotizar'`.
- `buildWhatsAppUrl`: limpia dígitos del teléfono y concatena `?text=${encodeURIComponent(message)}`.
- `getAvailableProducts`: filtra `p.available !== false`.
- `getCategories`, `shouldShowCategoryFilter` (`categories.length >= 2`), `getTags`, `filterProducts`.

- [ ] **Step 4: Ejecutar todas las pruebas para verificar que pasan**

Run: `node --test`
Expected: PASS (todas las pruebas de `tests/data.test.mjs` y `tests/catalog.test.mjs` en verde).

- [ ] **Step 5: Commit**

```bash
git add js/catalog.js tests/catalog.test.mjs
git commit -m "feat: add pure catalog filtering, pricing and WhatsApp URL helpers"
```

---

### Task 3: Interfaz web responsive, tema CSS y modal `<dialog>`

**Files:**
- Create: `css/theme.css`
- Create: `css/styles.css`
- Create: `index.html`
- Create: `js/app.js`

**Interfaces:**
- Consumes:
  - `./data/site.json` y `./data/products.json` vía `fetch`
  - Funciones de `./catalog.js` (`formatPrice`, `buildWhatsAppUrl`, `buildProductWhatsAppMessage`, `getAvailableProducts`, `getCategories`, `shouldShowCategoryFilter`, `getTags`, `filterProducts`)
- Produces:
  - Aplicación web completa en `index.html` lista para servirse estáticamente sin paso de compilación.

- [ ] **Step 1: Crear `css/theme.css` con variables de marca**

Definir en `:root` las variables de colores (fondo cálido claro `#faf8f5`, tarjetas `#ffffff`, texto `#1f2937`, texto secundario `#4b5563`, acento marca ámbar/madera `#b45309`, WhatsApp `#15803d`, Facebook `#1877f2`), tipografía de sistema legible, bordes, sombras suaves y radios.

- [ ] **Step 2: Crear `css/styles.css` (mobile-first)**

Estilos para:
- Header compacto sticky con marca/ubicación y botones a Facebook y WhatsApp.
- Barra de búsqueda y chips horizontales desplazables en móvil (`overflow-x: auto`) para categorías (oculta cuando solo hay 1 categoría) y etiquetas.
- Contador de resultados y estado vacío con botón `"Limpiar filtros"` + acceso directo a WhatsApp.
- Grilla `.catalog-grid`: 1 columna por defecto, 2 columnas desde `640px`, 3 columnas desde `1024px`.
- Tarjetas grandes con imagen `aspect-ratio: 4 / 3`, badge opcional, lista de `shortSpecs`, precio/`"Cotizar"`, botón secundario `"Ver detalles"` y primario `"Cotizar por WhatsApp"`.
- Modal `<dialog>` centrado y responsivo con galería (imagen principal + miniaturas activas), medidas, materiales, descripción y botones a WhatsApp y Facebook.
- Botón flotante discreto de WhatsApp en la esquina inferior derecha.

- [ ] **Step 3: Crear `index.html`**

Estructura semántica en español (`lang="es-CL"`) con header, barra de filtros, grilla de productos, estado vacío, `<dialog id="product-modal">` con botón `X` accesible (`aria-label="Cerrar detalle"`), botón flotante de WhatsApp, y `<script type="module" src="./js/app.js"></script>`.

- [ ] **Step 4: Crear `js/app.js`**

- Cargar `./data/site.json` y `./data/products.json` en paralelo con `fetch`. Si falla la carga, mostrar un mensaje claro con enlace alternativo.
- Renderizar tarjetas, chips y modal usando `document.createElement` y `textContent` (nunca inyectando datos JSON en `innerHTML`).
- Sincronizar búsqueda en tiempo real (`input`), chips de categoría/etiqueta y botón `"Limpiar filtros"`.
- Abrir `<dialog>` con `.showModal()` al tocar la foto, título o `"Ver detalles"`; permitir cambiar imagen al hacer clic en miniaturas; cerrar con `X`, clic en el backdrop del `<dialog>` o tecla `Escape` (nativa).

- [ ] **Step 5: Verificación local en navegador/servidor estático**

Levantar un servidor HTTP local temporal con Node en un solo comando, verificar que `index.html`, `./data/site.json`, `./data/products.json`, `./css/styles.css` y `./js/app.js` respondan HTTP 200 sin errores, y luego detenerlo.
Run: `node -e "const http=require('http'),fs=require('fs'),path=require('path');const m={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml'};const s=http.createServer((q,r)=>{const u=q.url==='/'?'/index.html':q.url;const f=path.join(process.cwd(),u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':m[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1',async()=>{const p=s.address().port;for(const u of ['/','/data/site.json','/data/products.json','/js/app.js','/css/styles.css']){const res=await fetch('http://127.0.0.1:'+p+u);if(res.status!==200)throw new Error(u+' -> '+res.status);}console.log('OK 200 all static assets');s.close()});"`
Expected: `OK 200 all static assets` (exit code 0).

- [ ] **Step 6: Commit**

```bash
git add index.html css/ js/app.js
git commit -m "feat: build responsive catalog UI, theme variables and product modal"
```

---

### Task 4: CI/CD con GitHub Actions + GitHub Pages y `README.md`

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: `tests/*.test.mjs` ejecutados con `node --test` y la raíz estática del repositorio.
- Produces: Workflow automático de CI/CD en GitHub y guía completa de operación en `README.md`.

- [ ] **Step 1: Crear `.github/workflows/deploy.yml`**

Configurar workflow con:
- Triggers: `push` a `main`, `pull_request` a `main` y `workflow_dispatch`.
- Permisos mínimos para Pages (`contents: read`, `pages: write`, `id-token: write`).
- Job `test`: `actions/checkout@v4`, `actions/setup-node@v4` (Node 22), `node --test`.
- Job `deploy` (`needs: test`, condición `if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'`):
  - `actions/checkout@v4`
  - `actions/configure-pages@v5`
  - `actions/upload-pages-artifact@v3` con `path: '.'`
  - `actions/deploy-pages@v4`

- [ ] **Step 2: Crear `README.md` en español**

Incluir secciones claras y breves para el desarrollador:
1. Qué es este prototipo (Etapa 1) y qué incluye.
2. Cómo previsualizarlo localmente (`npx serve .` o `python -m http.server 8080`).
3. Cómo ejecutar las pruebas (`node --test`).
4. Cómo reemplazar los datos del cliente (`data/site.json`), agregar/editar productos (`data/products.json`) y cambiar fotos (`images/products/`), incluyendo cómo funciona el precio opcional (`número`, `"Desde $..."` o `null`).
5. Cómo activar **GitHub Pages** (`Settings > Pages > Source: GitHub Actions`) y desplegar con `git push`.
6. Nota breve sobre la **Etapa 2 (Migración a Astro)** una vez que el cliente apruebe el prototipo.

- [ ] **Step 3: Verificar pruebas finales y estado de Git**

Run: `node --test`
Expected: PASS (todas las pruebas pasan).
Run: `git status`
Expected: solo `.github/workflows/deploy.yml` y `README.md` pendientes antes del commit.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: add GitHub Pages workflow and maintenance README"
```
