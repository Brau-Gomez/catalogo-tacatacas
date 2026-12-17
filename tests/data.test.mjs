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
