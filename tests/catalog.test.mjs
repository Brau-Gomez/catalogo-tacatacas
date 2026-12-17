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
  assert.equal(normalizeText('  Taca   Taca  '), 'taca taca');
  assert.equal(normalizeText(null), '');
  assert.equal(normalizeText(undefined), '');
});

test('formatPrice formatea CLP numérico, conserva texto y usa Cotizar para null/vacío', () => {
  assert.equal(formatPrice(289990), '$289.990');
  assert.equal(formatPrice('Desde $249.990'), 'Desde $249.990');
  assert.equal(formatPrice('  Desde $249.990  '), 'Desde $249.990');
  assert.equal(formatPrice(null), 'Cotizar');
  assert.equal(formatPrice(''), 'Cotizar');
  assert.equal(formatPrice('   '), 'Cotizar');
  assert.equal(formatPrice(undefined), 'Cotizar');
  assert.equal(formatPrice(Number.NaN), 'Cotizar');
});

test('buildWhatsAppUrl codifica caracteres especiales y genera mensaje por producto', () => {
  const msg = buildProductWhatsAppMessage('Taca-Taca Corporativo #1 & Eventos');
  const url = buildWhatsAppUrl('+56 9 1234-5678', msg);
  assert.ok(url.startsWith('https://wa.me/56912345678?text='));
  assert.ok(url.includes(encodeURIComponent('Taca-Taca Corporativo #1 & Eventos')));
  assert.equal(buildWhatsAppUrl('56912345678', 'A/B & #1'), 'https://wa.me/56912345678?text=A%2FB%20%26%20%231');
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

test('getTags devuelve etiquetas únicas de productos disponibles y respeta categoría seleccionada', () => {
  assert.deepEqual(getTags(sampleProducts), ['Hogar', 'Familiar', 'Comercial / Bar', 'Personalizable']);
  assert.deepEqual(getTags(sampleProducts, 'Todos'), ['Hogar', 'Familiar', 'Comercial / Bar', 'Personalizable']);

  const twoCats = [...sampleProducts, { ...sampleProducts[3], id: 'ping-2', available: true }];
  assert.deepEqual(getTags(twoCats, 'Mesas de Juego'), ['Exterior']);
  assert.deepEqual(getTags(twoCats, 'Taca-Tacas'), ['Hogar', 'Familiar', 'Comercial / Bar', 'Personalizable']);
});

test('filterProducts filtra por búsqueda sin tildes, etiqueta y categoría', () => {
  assert.equal(filterProducts(sampleProducts, { query: '  clasico  ' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { query: 'ninos' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { query: 'fichero' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { tag: 'Comercial / Bar' }).length, 1);
  assert.equal(filterProducts(sampleProducts, { query: 'bar', tag: 'Hogar' }).length, 0);
  assert.equal(filterProducts(sampleProducts, { query: 'oculta' }).length, 0);
  assert.equal(filterProducts(sampleProducts).length, 3);

  const twoCats = [...sampleProducts, { ...sampleProducts[3], id: 'ping-2', available: true }];
  assert.equal(filterProducts(twoCats, { category: 'Mesas de Juego' }).length, 1);
  assert.equal(filterProducts(twoCats, { category: 'Todos' }).length, 4);
});

test('filterProducts indexa materials y busca sin distinguir tildes ni mayúsculas', () => {
  const materialProducts = [
    {
      id: 'mat-1',
      name: 'Modelo Clásico',
      category: 'Taca-Tacas',
      tags: ['Hogar'],
      materials: 'Patas en pino cepillado y jugadores de aluminio pintado.',
      available: true
    },
    {
      id: 'mat-2',
      name: 'Modelo Nativo',
      category: 'Taca-Tacas',
      tags: ['Personalizable'],
      materials: 'Enchapado en madera nativa seleccionada (raulí o lenga).',
      available: true
    }
  ];

  assert.deepEqual(
    filterProducts(materialProducts, { query: 'aluminio' }).map((p) => p.id),
    ['mat-1']
  );
  assert.deepEqual(
    filterProducts(materialProducts, { query: 'pino' }).map((p) => p.id),
    ['mat-1']
  );
  assert.deepEqual(
    filterProducts(materialProducts, { query: 'raulí' }).map((p) => p.id),
    ['mat-2']
  );
  assert.deepEqual(
    filterProducts(materialProducts, { query: 'rauli' }).map((p) => p.id),
    ['mat-2']
  );
  assert.deepEqual(
    filterProducts(materialProducts, { query: 'RAULÍ' }).map((p) => p.id),
    ['mat-2']
  );
});

test('getTags deduplica etiquetas sin distinguir mayúsculas ni tildes conservando el primer texto', () => {
  const duplicateTagProducts = [
    {
      id: 'dup-1',
      name: 'Modelo A',
      category: 'Taca-Tacas',
      tags: ['Hogar', 'hogar', 'Hógar'],
      available: true
    }
  ];

  assert.deepEqual(getTags(duplicateTagProducts), ['Hogar']);
});
