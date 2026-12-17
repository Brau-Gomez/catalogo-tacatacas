# Catálogo de Taca-Tacas (Prototipo Etapa 1)

Sitio web estático pensado para mostrar y cotizar taca-tacas por WhatsApp con **$0/mes de hosting** en GitHub Pages, sin frameworks ni dependencias npm en build o runtime.

## Qué incluye este prototipo

- **Interfaz responsive en español (Chile)** (`index.html`, `css/theme.css`, `css/styles.css`): barra de marca, buscador sin tildes, filtros por etiqueta/categoría, grilla de productos, modal con galería de fotos y ficha técnica, y enlaces directos a WhatsApp (`wa.me`) y Facebook.
- **Lógica modular en Vanilla JS** (`js/catalog.js`, `js/app.js`): carga dinámica de JSON con rutas relativas (`./data/...`, `images/...`), compatible con subrutas de GitHub Pages (`https://<usuario>.github.io/<repo>/`).
- **Datos centralizados** (`data/site.json`, `data/products.json`) y **placeholders SVG** (`images/products/*.svg`) listos para reemplazar por fotos reales.
- **Pruebas automatizadas** (`tests/*.test.mjs`) con el runner nativo `node --test`.
- **CI/CD con GitHub Actions** (`.github/workflows/deploy.yml`) para validar pruebas y desplegar automáticamente en GitHub Pages.

---

## Previsualización local

Como el catálogo carga los archivos JSON mediante `fetch`, debes abrirlo desde un servidor HTTP local (no directamente con `file://`):

```bash
# Opción 1: Node (npx)
npx serve .

# Opción 2: Python 3
python -m http.server 8080
```

Luego abre `http://localhost:3000` (con `serve`) o `http://localhost:8080` (con Python) en tu navegador.

---

## Ejecutar pruebas

Requiere **Node.js 22** (o superior con soporte nativo de `node:test`):

```bash
node --test
```

Las pruebas verifican:
- `tests/catalog.test.mjs`: normalización de texto, formato de precios CLP, construcción de URLs de WhatsApp, filtros y visibilidad de categorías.
- `tests/data.test.mjs`: estructura requerida de `data/site.json` y `data/products.json`, unicidad de `id`, rutas relativas sin `/` inicial y existencia real de cada imagen declarada.

---

## Cómo editar contenido e imágenes

### 1. Datos de la tienda (`data/site.json`)

Reemplaza los valores de ejemplo por los datos reales del taller o cliente:

```json
{
  "brandName": "Taller Taca-Taca Chile",
  "tagline": "Taca-tacas artesanales y comerciales a pedido, directo de taller",
  "whatsappNumber": "56912345678",
  "whatsappGeneralMessage": "Hola, quiero consultar por los taca-tacas disponibles y valores de despacho.",
  "facebookUrl": "https://www.facebook.com/tucatatalogo",
  "location": "Santiago, Chile",
  "footerNote": "Fabricación chilena a pedido • Despachos en Santiago y envío a regiones por coordinar"
}
```

- `whatsappNumber`: solo dígitos, con código de país (por ejemplo `569...` para Chile, sin `+` ni espacios).
- `facebookUrl`: URL completa con `https://`.

### 2. Productos (`data/products.json`)

Cada objeto del arreglo representa un modelo del catálogo. Campos principales:

- `id`: identificador único (texto sin espacios).
- `name`, `category`, `tags` (arreglo con al menos 1 etiqueta), `shortSpecs` (arreglo con al menos 2 puntos), `description`, `dimensions`, `materials`.
- `price` (campo opcional / flexible):
  - **Número** (ej. `289990`): se formatea automáticamente en pesos chilenos (`$289.990`).
  - **Texto** (ej. `"Desde $480.000"`): se muestra tal cual.
  - **`null`** (o cadena vacía): muestra `"Cotizar"`.
- `badge`: texto breve de destacado (ej. `"Más pedido"`) o `null` si no aplica.
- `available`: `true` para mostrar el producto en el catálogo, `false` para ocultarlo sin borrarlo del JSON.
- `images`: arreglo con al menos una ruta **relativa** sin `/` inicial (ej. `"images/products/taca-clasico.jpg"`).

### 3. Imágenes (`images/products/`)

1. Guarda las fotos reales (`.webp`, `.jpg`, `.png` o `.svg`) dentro de `images/products/`.
2. Actualiza el arreglo `images` en `data/products.json` usando rutas relativas como `"images/products/mi-foto.webp"`.
3. Ejecuta `node --test` para confirmar que todas las rutas existen y son válidas.

---

## Activar GitHub Pages y desplegar

1. Sube el repositorio a GitHub y asegúrate de que la rama principal sea `main`.
2. En GitHub, ve a **Settings > Pages**.
3. En **Build and deployment > Source**, selecciona **GitHub Actions**.
4. Haz `git push` a `main` (o ejecuta manualmente el workflow **Test & Deploy to GitHub Pages** desde la pestaña **Actions**).

El workflow ejecutará `node --test` y, si todas las pruebas pasan, publicará la raíz estática en GitHub Pages. En `pull_request` hacia `main` solo se ejecutan las pruebas sin desplegar.

---

## Etapa 2: Migración a Astro

Una vez que el cliente valide el diseño, textos, fotos y flujo de cotización por WhatsApp, el proyecto está preparado para migrar a **Astro** sin reescribir los datos:

- `data/site.json`, `data/products.json` e `images/products/` conservan su esquema y se reutilizan directamente en colecciones o páginas estáticas de Astro.
- Permitirá generar URLs individuales por producto (mejor SEO), optimizar imágenes en build y escalar a nuevas secciones manteniendo el hosting estático gratuito en GitHub Pages.
