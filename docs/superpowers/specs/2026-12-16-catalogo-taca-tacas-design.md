# Diseño: Catálogo Web para Cotización de Taca-Tacas

**Fecha:** 2026-12-16  
**Estado:** Aprobado  
**Enfoque elegido:** Estrategia en 2 etapas — Etapa 1 (Prototipo actual): HTML + CSS + JS puro (ES modules) + JSON local + GitHub Actions/Pages; Etapa 2 (post-aprobación del cliente): Migración a Astro reutilizando los mismos archivos JSON, estilos e imágenes.

---

## 1. Propósito y Contexto

- **Cliente:** Vendedor independiente (+50 años, perfil no técnico) que necesita una página web simple y directa para promocionar sus taca-tacas y recibir solicitudes de cotización por **WhatsApp** y **Facebook**.
- **Presupuesto del proyecto:** \$100.000–\$150.000 CLP. El alojamiento debe tener costo mensual **\$0** (despliegue estático en Cloudflare Pages, Netlify o Vercel).
- **Mantenimiento:** El desarrollador gestionará las actualizaciones de productos, precios y fotos directamente en archivos de datos locales del repositorio (sin panel de administración para el cliente).
- **Alcance inicial y evolución:** Sitio de **catálogo único** (sin página *Home* ni secciones institucionales adicionales). Parte únicamente con taca-tacas, pero queda preparado para incorporar nuevas categorías de productos en una segunda etapa sin rehacer la aplicación.

---

## 2. Objetivos, No-Objetivos y Anti-Objetivos

### Objetivos
- Presentar los productos con protagonismo visual, información clara y carga rápida en teléfonos.
- Facilitar la búsqueda y el filtrado inmediato sin recargar la página.
- Convertir cada visita en un mensaje directo de **WhatsApp** prellenado con el nombre del modelo consultado, o en una visita a la página de **Facebook** del cliente.
- Permitir cambiar marca, contactos, productos e imágenes editando únicamente dos archivos JSON (`site.json` y `products.json`) y una carpeta de imágenes.
- Servir como proyecto introductorio limpio y bien estructurado para aprender **Astro**.

### No-Objetivos
- Carrito de compras, pasarelas de pago online o cálculo de envíos.
- Cuentas de usuario, inicio de sesión o panel de administración / CMS.
- Blog, páginas separadas ("Inicio", "Nosotros", "Contacto") o formularios con backend.
- Base de datos o servidor en ejecución.

### Anti-Objetivos
- Una interfaz que se vea vacía o sobredimensionada al partir con pocos modelos (4 a 8 taca-tacas).
- Dependencias pesadas o complejas que se rompan con el tiempo para un proyecto de mantención esporádica.
- Textos pequeños o botones incómodos de tocar desde un teléfono móvil.

---

## 3. Restricciones

- **Costo mensual \$0:** Salida 100% estática (`dist/`) compatible con planes gratuitos de Cloudflare Pages, Netlify o Vercel.
- **Datos de ejemplo listos para reemplazar:** Aún no existen datos ni fotos reales del cliente; todo debe entregarse con datos de ejemplo realistas para Chile y centralizados para reemplazo rápido.
- **Mobile-first:** La mayoría de las visitas llegará desde enlaces compartidos en Facebook y WhatsApp en teléfonos móviles.

---

## 4. Enfoques Considerados y Elección

| Enfoque | Descripción | Ventajas | Desventajas | Estado |
|---|---|---|---|---|
| **A: HTML + CSS + JS puro + JSON** | Sitio estático sin herramientas de compilación. | Máxima simplicidad, cero dependencias y entrega inmediata para validar con el cliente. | Menos modular al crecer a múltiples secciones o páginas. | **Elegido para Etapa 1 (Prototipo)** |
| **B: Astro + JSON local** | Componentes Astro que generan HTML estático optimizado leyendo archivos JSON locales. | Rendimiento excelente, SEO sólido, estructura modular limpia para escalar y aprender Astro. | Requiere Node.js para compilar (`npm run build`) antes de validar el prototipo. | **Elegido para Etapa 2 (Post-aprobación)** |
| **C: React + Vite + Tailwind** | SPA ligera en React con estilos utilitarios. | Cómodo para lógica compleja de estado o carrito. | Peso y complejidad innecesarios para un catálogo estático de una sola vista. | Descartado |

---

## 5. Diseño Funcional y Experiencia de Usuario (Opción 1: Vitrina Visual)

### Encabezado compacto
- Muestra el nombre de la marca / logo configurable y subtítulo breve.
- Accesos directos en la barra superior hacia **Facebook** y **WhatsApp** (consulta general).

### Barra de búsqueda y filtros
- **Buscador en tiempo real:** Insensible a mayúsculas y tildes (por ejemplo, buscar `"clasico"` encuentra `"Clásico"`). Filtra por nombre, descripción, especificaciones, categoría y etiquetas.
- **Filtros por etiquetas (chips horizontales):** `"Todos"` seguido de las etiquetas de uso/tipo presentes en los productos (por ejemplo: `Hogar`, `Comercial / Bar`, `Personalizable`).
- **Escalabilidad automática de categorías:** Cuando `products.json` contenga **2 o más valores distintos** en `category`, aparecerá automáticamente una fila de filtro por categoría sobre las etiquetas, sin necesidad de modificar el código.
- **Contador y estado vacío:** Muestra cuántos productos coinciden con la búsqueda/filtro. Si no hay resultados, muestra un mensaje amigable con botón **"Limpiar filtros"** y un enlace directo a **WhatsApp** para consultar por modelos a pedido.

### Grilla de tarjetas grandes
- Distribución responsiva: **1 columna** en móvil, **2 columnas** en tablet y **3 columnas** en escritorio.
- Cada tarjeta incluye:
  - Foto protagonista con relación de aspecto `4:3`.
  - Insignia destacada opcional (`badge`, ej. `"Más pedido"`).
  - Nombre del modelo y 2–3 especificaciones cortas (`shortSpecs`).
  - **Precio opcional:**
    - Si `price` es número (ej. `289990`), se formatea en pesos chilenos (`$289.990`).
    - Si `price` es texto (ej. `"Desde $249.990"`), se muestra tal cual.
    - Si `price` es `null` o vacío, muestra `"Cotizar"`.
  - Botón secundario **"Ver detalles"** y botón primario **"Cotizar por WhatsApp"**.

### Vista rápida en Modal (`<dialog>` nativo)
- Se abre al hacer clic/tap en la foto, el título o el botón **"Ver detalles"** de cualquier tarjeta.
- Se cierra con el botón `X`, la tecla `Escape` o haciendo clic fuera del cuadro del modal.
- Contenido del modal:
  - Galería de imágenes (foto principal + miniaturas seleccionables si el producto tiene más de una foto).
  - Nombre, categoría/etiquetas, descripción completa, medidas (`dimensions`) y materiales (`materials`).
  - Precio opcional o `"Cotizar"`.
  - Botón primario **"Cotizar este modelo por WhatsApp"** (abre `wa.me` con mensaje prellenado incluyendo el nombre del modelo).
  - Botón secundario **"Ver en Facebook"**.

### Botón flotante de WhatsApp
- Botón discreto fijo en la esquina inferior derecha para iniciar una consulta general desde cualquier punto del desplazamiento.

---

## 6. Arquitectura Técnica y Estructura de Datos

### Stack y estilo
- **Etapa 1 (Prototipo actual):** HTML5 + CSS3 + JavaScript vanilla (ES Modules), sin dependencias externas ni paso de compilación.
- **Etapa 2 (Post-aprobación del cliente):** Migración a Astro en modo estático (`output: 'static'`), reutilizando los mismos JSON, variables CSS e imágenes.
- **Estilos:** CSS puro con variables en `css/theme.css` (`:root` con colores de marca, fondos, tipografía, bordes y radios) para adaptar la identidad visual del cliente editando un único bloque, sin sobrecarga de Tailwind.
- **Interactividad:** JavaScript vanilla liviano separado en lógica pura (`js/catalog.js`) y controlador de interfaz (`js/app.js`).

### CI/CD y Despliegue (Opción 2 — 100% en GitHub)
- **Repositorio:** Alojado en GitHub, con workflow `.github/workflows/deploy.yml`.
- **Flujo automático:** En cada `git push` a `main` (y ejecución manual `workflow_dispatch`), GitHub Actions ejecuta las pruebas (`node --test`, validando `data/site.json`, `data/products.json` y lógica de catálogo) y despliega automáticamente los archivos estáticos a **GitHub Pages** (`actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`).

### Archivos de datos centralizados
1. **`data/site.json`**
   - `brandName`: Nombre comercial del cliente.
   - `tagline`: Bajada corta de presentación.
   - `whatsappNumber`: Número en formato internacional sin `+` (ej. `"56912345678"`).
   - `whatsappGeneralMessage`: Mensaje predeterminado para consultas generales.
   - `facebookUrl`: Enlace a la página o perfil de Facebook del cliente.
   - `location`: Ciudad o zona de despacho/retiro (ej. `"Santiago, Chile"`).
   - `footerNote`: Texto breve de pie de página.

2. **`data/products.json`**
   Arreglo de objetos con el siguiente esquema por producto:
   - `id` (`string`): Identificador único tipo slug.
   - `name` (`string`): Nombre del modelo.
   - `category` (`string`): Categoría (ej. `"Taca-Tacas"`).
   - `tags` (`string[]`): Etiquetas de uso/tipo para filtrado rápido.
   - `price` (`number | string | null`): Número en CLP, texto libre o `null` para mostrar `"Cotizar"`.
   - `shortSpecs` (`string[]`): Lista breve de 2–3 atributos visibles en la tarjeta.
   - `description` (`string`): Descripción detallada para el modal.
   - `dimensions` (`string`): Medidas aproximadas.
   - `materials` (`string`): Materiales principales de fabricación.
   - `images` (`string[]`): Rutas relativas a las imágenes en `images/products/`.
   - `badge` (`string | null`): Etiqueta destacada opcional (ej. `"Más pedido"`).
   - `available` (`boolean`, por defecto `true`): Permite ocultar un modelo temporalmente sin borrarlo del archivo.

### Datos de ejemplo iniciales
- **6 modelos realistas de taca-tacas** pensados para el mercado chileno, combinando:
  - Precios numéricos (ej. `289990`).
  - Precios referenciales en texto (ej. `"Desde $249.990"`).
  - Modelos sin precio (`null` → `"Cotizar"`).
- **Imágenes placeholder SVG locales** en `images/products/` para que el catálogo funcione 100% offline y sin enlaces rotos desde el primer momento.

### Documentación de mantenimiento
- **`README.md` en español** con instrucciones paso a paso para:
  - Previsualizar el prototipo en local.
  - Editar `data/site.json` con los datos reales del cliente.
  - Agregar, editar u ocultar productos en `data/products.json`.
  - Reemplazar las imágenes placeholder por fotos reales.
  - Activar GitHub Pages y desplegar vía `git push`, además de la ruta de migración a Astro en Etapa 2.

---

## 7. Qué Queda a Criterio del Implementador

- Paleta inicial exacta del tema claro (sugerida: fondo cálido claro, texto oscuro de alto contraste, acento madera/ámbar para marca, verde WhatsApp accesible y azul Facebook).
- Micro-animaciones sutiles, espaciados y atributos de accesibilidad (`aria-label`, manejo de foco al cerrar el modal).
- Organización interna de los archivos de Etapa 1 (`index.html`, `css/theme.css`, `css/styles.css`, `js/catalog.js`, `js/app.js`, `.github/workflows/deploy.yml`, `README.md`) y de los futuros componentes en Etapa 2 (Astro).
