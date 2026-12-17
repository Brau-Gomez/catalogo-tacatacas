const clpFormatter = new Intl.NumberFormat('es-CL', {
  maximumFractionDigits: 0
});

/**
 * Normaliza un texto eliminando diacríticos, convirtiendo a minúsculas y colapsando espacios.
 * @param {unknown} text
 * @returns {string}
 */
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Formatea un precio en pesos chilenos (CLP), conserva textos informativos o retorna "Cotizar".
 * @param {number|string|null|undefined} price
 * @returns {string}
 */
export function formatPrice(price) {
  if (typeof price === 'number' && Number.isFinite(price)) {
    return `$${clpFormatter.format(price)}`;
  }
  if (typeof price === 'string') {
    const trimmed = price.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  return 'Cotizar';
}

/**
 * Construye una URL oficial de WhatsApp (wa.me) con teléfono limpio y mensaje codificado.
 * @param {string} phoneNumber
 * @param {string} message
 * @returns {string}
 */
export function buildWhatsAppUrl(phoneNumber, message) {
  const cleanPhone = String(phoneNumber ?? '').replace(/\D/g, '');
  const encodedMessage = encodeURIComponent(String(message ?? ''));
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

/**
 * Genera el mensaje predeterminado en español para cotizar un producto por WhatsApp.
 * @param {string} productName
 * @returns {string}
 */
export function buildProductWhatsAppMessage(productName) {
  const name = typeof productName === 'string' ? productName.trim() : '';
  if (!name) {
    return 'Hola, me gustaría cotizar alguno de sus modelos disponibles y consultar por disponibilidad y despacho.';
  }
  return `Hola, me gustaría cotizar el modelo "${name}" y consultar por disponibilidad y despacho.`;
}

/**
 * Devuelve solo los productos disponibles (available !== false).
 * @param {Array<object>} products
 * @returns {Array<object>}
 */
export function getAvailableProducts(products) {
  if (!Array.isArray(products)) {
    return [];
  }
  return products.filter((product) => Boolean(product) && product.available !== false);
}

function collectUniqueStrings(values) {
  const seen = new Set();
  const result = [];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    const normalized = normalizeText(trimmed);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(trimmed);
  }
  return result;
}

function isAllFilter(value) {
  const normalized = normalizeText(value);
  return !normalized || normalized === 'todos';
}

/**
 * Obtiene las categorías únicas de los productos disponibles en orden de aparición.
 * @param {Array<object>} products
 * @returns {Array<string>}
 */
export function getCategories(products) {
  return collectUniqueStrings(
    getAvailableProducts(products).map((product) => product.category)
  );
}

/**
 * Indica si debe mostrarse el filtro de categorías (cuando existen 2 o más categorías disponibles).
 * @param {Array<object>} products
 * @returns {boolean}
 */
export function shouldShowCategoryFilter(products) {
  return getCategories(products).length >= 2;
}

/**
 * Obtiene las etiquetas únicas de productos disponibles, opcionalmente acotadas a una categoría.
 * @param {Array<object>} products
 * @param {string} [selectedCategory]
 * @returns {Array<string>}
 */
export function getTags(products, selectedCategory) {
  const available = getAvailableProducts(products);
  const normalizedCategory = normalizeText(selectedCategory);
  const scoped = isAllFilter(selectedCategory)
    ? available
    : available.filter((product) => normalizeText(product.category) === normalizedCategory);

  return collectUniqueStrings(
    scoped.flatMap((product) => (Array.isArray(product.tags) ? product.tags : []))
  );
}

function getSearchableText(product) {
  const parts = [
    product.name,
    product.description,
    product.category,
    product.materials,
    ...(Array.isArray(product.tags) ? product.tags : []),
    ...(Array.isArray(product.shortSpecs) ? product.shortSpecs : [])
  ];
  return normalizeText(parts.filter((part) => typeof part === 'string').join(' '));
}

/**
 * Filtra los productos disponibles por categoría, etiqueta y texto de búsqueda sin tildes.
 * @param {Array<object>} products
 * @param {{ query?: string, tag?: string, category?: string }} [filters]
 * @returns {Array<object>}
 */
export function filterProducts(products, filters = {}) {
  const { query, tag, category } = filters ?? {};
  const normalizedCategory = normalizeText(category);
  const normalizedTag = normalizeText(tag);
  const normalizedQuery = normalizeText(query);
  const checkCategory = !isAllFilter(category);
  const checkTag = !isAllFilter(tag);

  return getAvailableProducts(products).filter((product) => {
    if (checkCategory && normalizeText(product.category) !== normalizedCategory) {
      return false;
    }
    if (
      checkTag &&
      (!Array.isArray(product.tags) ||
        !product.tags.some((productTag) => normalizeText(productTag) === normalizedTag))
    ) {
      return false;
    }
    if (normalizedQuery && !getSearchableText(product).includes(normalizedQuery)) {
      return false;
    }
    return true;
  });
}
