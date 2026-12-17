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
} from './catalog.js';

const ALL_FILTER = 'Todos';

const state = {
  site: null,
  availableProducts: [],
  query: '',
  category: ALL_FILTER,
  tag: ALL_FILTER
};

const dom = {
  brandName: document.getElementById('brand-name'),
  brandLocation: document.getElementById('brand-location'),
  brandTagline: document.getElementById('brand-tagline'),
  headerFacebook: document.getElementById('header-facebook'),
  headerWhatsapp: document.getElementById('header-whatsapp'),
  footerNote: document.getElementById('footer-note'),
  floatingWhatsapp: document.getElementById('floating-whatsapp'),
  searchInput: document.getElementById('search-input'),
  searchFilters: document.getElementById('search-filters'),
  categoryFilterGroup: document.getElementById('category-filter-group'),
  categorySelect: document.getElementById('category-select'),
  tagFilterGroup: document.getElementById('tag-filter-group'),
  tagSelect: document.getElementById('tag-select'),
  resultsCount: document.getElementById('results-count'),
  toolbarClearBtn: document.getElementById('toolbar-clear-btn'),
  statusBanner: document.getElementById('status-banner'),
  statusMessage: document.getElementById('status-message'),
  statusActions: document.getElementById('status-actions'),
  catalogGrid: document.getElementById('catalog-grid'),
  emptyState: document.getElementById('empty-state'),
  emptyClearBtn: document.getElementById('empty-clear-btn'),
  emptyWhatsappLink: document.getElementById('empty-whatsapp-link'),
  modal: document.getElementById('product-modal'),
  modalClose: document.getElementById('modal-close'),
  modalMainImage: document.getElementById('modal-main-image'),
  modalThumbs: document.getElementById('modal-thumbs'),
  modalBadge: document.getElementById('modal-badge'),
  modalTitle: document.getElementById('modal-title'),
  modalPrice: document.getElementById('modal-price'),
  modalMeta: document.getElementById('modal-meta'),
  modalCategory: document.getElementById('modal-category'),
  modalTags: document.getElementById('modal-tags'),
  modalDescription: document.getElementById('modal-description'),
  modalDimensions: document.getElementById('modal-dimensions'),
  modalMaterials: document.getElementById('modal-materials'),
  modalWhatsappLink: document.getElementById('modal-whatsapp-link'),
  modalFacebookLink: document.getElementById('modal-facebook-link')
};

function clearElement(element) {
  element.replaceChildren();
}

function sanitizeExternalUrl(rawUrl, fallbackUrl = '#') {
  if (typeof rawUrl !== 'string') {
    return fallbackUrl;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return fallbackUrl;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return fallbackUrl;
  }
  return fallbackUrl;
}

function sanitizeRelativeAssetPath(rawPath) {
  if (typeof rawPath !== 'string') {
    return '';
  }
  const trimmed = rawPath.trim();
  if (!trimmed || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith('//')) {
    return '';
  }
  if (trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return trimmed;
  }
  return `./${trimmed.replace(/^\/+/, '')}`;
}

function getGeneralWhatsAppUrl(site) {
  const phone = site?.whatsappNumber ?? '';
  const message =
    site?.whatsappGeneralMessage ??
    'Hola, quiero consultar por los taca-tacas disponibles.';
  return buildWhatsAppUrl(phone, message);
}

function applySiteMetadata(site) {
  const brandName = site?.brandName || 'Catálogo de Taca-Tacas';
  document.title = `${brandName} — Catálogo`;
  dom.brandName.textContent = brandName;
  dom.brandLocation.textContent = site?.location || '';
  dom.brandLocation.hidden = !site?.location;
  dom.brandTagline.textContent = site?.tagline || '';
  dom.brandTagline.hidden = !site?.tagline;
  dom.footerNote.textContent = site?.footerNote || brandName;

  const generalWaUrl = sanitizeExternalUrl(getGeneralWhatsAppUrl(site));
  const fbUrl = sanitizeExternalUrl(site?.facebookUrl, 'https://www.facebook.com');

  dom.headerWhatsapp.href = generalWaUrl;
  dom.floatingWhatsapp.href = generalWaUrl;
  dom.emptyWhatsappLink.href = generalWaUrl;
  dom.headerFacebook.href = fbUrl;
  dom.modalFacebookLink.href = fbUrl;
}

function hasActiveFilters() {
  return (
    state.query.trim().length > 0 ||
    state.category !== ALL_FILTER ||
    state.tag !== ALL_FILTER
  );
}

function renderSelectOptions(selectEl, items, selectedValue, allLabel) {
  clearElement(selectEl);

  const allOption = document.createElement('option');
  allOption.value = ALL_FILTER;
  allOption.textContent = allLabel;
  selectEl.appendChild(allOption);

  for (const item of items) {
    const option = document.createElement('option');
    option.value = item;
    option.textContent = item;
    selectEl.appendChild(option);
  }

  selectEl.value = selectedValue;
}

function renderFilters() {
  const showCategories = shouldShowCategoryFilter(state.availableProducts);
  dom.categoryFilterGroup.hidden = !showCategories;

  if (showCategories) {
    const categories = getCategories(state.availableProducts);
    renderSelectOptions(
      dom.categorySelect,
      categories,
      state.category,
      'Todas las categorías'
    );
  } else {
    state.category = ALL_FILTER;
    clearElement(dom.categorySelect);
  }

  const tags = getTags(state.availableProducts, state.category);
  const normalizedStateTag = normalizeText(state.tag);
  if (
    state.tag !== ALL_FILTER &&
    (tags.length === 0 ||
      !tags.some((tag) => normalizeText(tag) === normalizedStateTag))
  ) {
    state.tag = ALL_FILTER;
  }

  const showTags = tags.length > 0;
  dom.tagFilterGroup.hidden = !showTags;
  dom.searchFilters.hidden = !showCategories && !showTags;

  if (showTags) {
    renderSelectOptions(dom.tagSelect, tags, state.tag, 'Todos los usos');
  } else {
    clearElement(dom.tagSelect);
  }
}

function getProductImages(product) {
  if (!Array.isArray(product?.images)) {
    return [];
  }
  return product.images
    .map((path) => sanitizeRelativeAssetPath(path))
    .filter(Boolean);
}

function setModalActiveImage(imagePath, productName, activeIndex, thumbButtons) {
  dom.modalMainImage.src = imagePath;
  dom.modalMainImage.alt = `${productName} — vista ${activeIndex + 1}`;
  thumbButtons.forEach((btn, idx) => {
    btn.setAttribute('aria-pressed', String(idx === activeIndex));
  });
}

function openProductModal(product) {
  if (!product) {
    return;
  }

  const name = product.name || 'Modelo de Taca-Taca';
  const badge = typeof product.badge === 'string' ? product.badge.trim() : '';

  dom.modalBadge.textContent = badge;
  dom.modalBadge.hidden = !badge;
  dom.modalTitle.textContent = name;
  dom.modalPrice.textContent = formatPrice(product.price);

  const category = typeof product.category === 'string' ? product.category.trim() : '';
  dom.modalCategory.textContent = category;
  dom.modalCategory.hidden = !category;

  clearElement(dom.modalTags);
  if (Array.isArray(product.tags)) {
    for (const tag of product.tags) {
      if (typeof tag !== 'string' || !tag.trim()) continue;
      const li = document.createElement('li');
      li.className = 'tag-pill';
      li.textContent = tag.trim();
      dom.modalTags.appendChild(li);
    }
  }
  const hasTags = dom.modalTags.childElementCount > 0;
  dom.modalTags.hidden = !hasTags;
  dom.modalMeta.hidden = !category && !hasTags;

  dom.modalDescription.textContent =
    product.description || 'Modelo fabricado a pedido en nuestro taller.';
  dom.modalDimensions.textContent = product.dimensions || 'Consultar medidas disponibles';
  dom.modalMaterials.textContent = product.materials || 'Consultar terminaciones y materiales';

  const productWaUrl = buildWhatsAppUrl(
    state.site?.whatsappNumber ?? '',
    buildProductWhatsAppMessage(name)
  );
  dom.modalWhatsappLink.href = sanitizeExternalUrl(productWaUrl);
  dom.modalFacebookLink.href = sanitizeExternalUrl(
    state.site?.facebookUrl,
    'https://www.facebook.com'
  );

  const images = getProductImages(product);
  clearElement(dom.modalThumbs);

  if (images.length > 0) {
    dom.modalMainImage.hidden = false;
    const thumbButtons = [];

    if (images.length > 1) {
      dom.modalThumbs.hidden = false;
      images.forEach((imagePath, index) => {
        const thumbBtn = document.createElement('button');
        thumbBtn.type = 'button';
        thumbBtn.className = 'modal-thumb-btn';
        thumbBtn.setAttribute('aria-label', `Ver imagen ${index + 1} de ${name}`);
        thumbBtn.setAttribute('aria-pressed', String(index === 0));

        const thumbImg = document.createElement('img');
        thumbImg.className = 'modal-thumb-img';
        thumbImg.src = imagePath;
        thumbImg.alt = '';
        thumbImg.loading = 'lazy';

        thumbBtn.appendChild(thumbImg);
        thumbBtn.addEventListener('click', () => {
          setModalActiveImage(imagePath, name, index, thumbButtons);
        });

        thumbButtons.push(thumbBtn);
        dom.modalThumbs.appendChild(thumbBtn);
      });
    } else {
      dom.modalThumbs.hidden = true;
    }

    setModalActiveImage(images[0], name, 0, thumbButtons);
  } else {
    dom.modalMainImage.hidden = true;
    dom.modalMainImage.removeAttribute('src');
    dom.modalMainImage.alt = '';
    dom.modalThumbs.hidden = true;
  }

  if (typeof dom.modal.showModal === 'function') {
    dom.modal.showModal();
  } else {
    dom.modal.setAttribute('open', '');
  }
}

function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const name = product.name || 'Taca-Taca';
  const images = getProductImages(product);

  const mediaButton = document.createElement('button');
  mediaButton.type = 'button';
  mediaButton.className = 'card-media-btn';
  mediaButton.setAttribute('aria-label', `Ver detalles de ${name}`);
  mediaButton.addEventListener('click', () => openProductModal(product));

  if (images.length > 0) {
    const img = document.createElement('img');
    img.className = 'card-image';
    img.src = images[0];
    img.alt = name;
    img.loading = 'lazy';
    mediaButton.appendChild(img);
  }

  if (typeof product.badge === 'string' && product.badge.trim()) {
    const badge = document.createElement('span');
    badge.className = 'card-badge';
    badge.textContent = product.badge.trim();
    mediaButton.appendChild(badge);
  }

  card.appendChild(mediaButton);

  const body = document.createElement('div');
  body.className = 'card-body';

  const header = document.createElement('div');
  header.className = 'card-header';

  const title = document.createElement('h2');
  title.className = 'card-title';

  const titleBtn = document.createElement('button');
  titleBtn.type = 'button';
  titleBtn.className = 'card-title-btn';
  titleBtn.textContent = name;
  titleBtn.addEventListener('click', () => openProductModal(product));
  title.appendChild(titleBtn);

  const price = document.createElement('p');
  price.className = 'card-price';
  price.textContent = formatPrice(product.price);

  header.append(title, price);
  body.appendChild(header);

  if (Array.isArray(product.shortSpecs) && product.shortSpecs.length > 0) {
    const specsList = document.createElement('ul');
    specsList.className = 'card-specs';
    for (const spec of product.shortSpecs) {
      if (typeof spec !== 'string' || !spec.trim()) continue;
      const li = document.createElement('li');
      li.textContent = spec.trim();
      specsList.appendChild(li);
    }
    if (specsList.childElementCount > 0) {
      body.appendChild(specsList);
    }
  }

  if (Array.isArray(product.tags) && product.tags.length > 0) {
    const tagsRow = document.createElement('div');
    tagsRow.className = 'card-tags';
    for (const tag of product.tags) {
      if (typeof tag !== 'string' || !tag.trim()) continue;
      const pill = document.createElement('span');
      pill.className = 'tag-pill';
      pill.textContent = tag.trim();
      tagsRow.appendChild(pill);
    }
    if (tagsRow.childElementCount > 0) {
      body.appendChild(tagsRow);
    }
  }

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const detailsBtn = document.createElement('button');
  detailsBtn.type = 'button';
  detailsBtn.className = 'btn btn-secondary';
  detailsBtn.textContent = 'Ver detalles';
  detailsBtn.addEventListener('click', () => openProductModal(product));

  const whatsappLink = document.createElement('a');
  whatsappLink.className = 'btn btn-whatsapp';
  whatsappLink.textContent = 'Cotizar por WhatsApp';
  whatsappLink.target = '_blank';
  whatsappLink.rel = 'noopener noreferrer';
  whatsappLink.href = sanitizeExternalUrl(
    buildWhatsAppUrl(
      state.site?.whatsappNumber ?? '',
      buildProductWhatsAppMessage(name)
    )
  );

  actions.append(detailsBtn, whatsappLink);
  body.appendChild(actions);
  card.appendChild(body);

  return card;
}

function updateResultsCount(filteredCount, totalCount) {
  if (totalCount === 0) {
    dom.resultsCount.textContent = 'No hay modelos disponibles por el momento.';
    return;
  }

  if (!hasActiveFilters()) {
    dom.resultsCount.textContent =
      totalCount === 1
        ? '1 modelo disponible'
        : `${totalCount} modelos disponibles`;
    return;
  }

  dom.resultsCount.textContent = `Mostrando ${filteredCount} de ${totalCount} modelos`;
}

function renderCatalog() {
  const totalCount = state.availableProducts.length;
  const filtered = filterProducts(state.availableProducts, {
    query: state.query,
    category: state.category,
    tag: state.tag
  });

  updateResultsCount(filtered.length, totalCount);
  dom.toolbarClearBtn.hidden = !hasActiveFilters();

  clearElement(dom.catalogGrid);

  if (filtered.length === 0) {
    dom.catalogGrid.hidden = true;
    dom.emptyState.hidden = false;
    return;
  }

  dom.emptyState.hidden = true;
  dom.catalogGrid.hidden = false;

  const fragment = document.createDocumentFragment();
  for (const product of filtered) {
    fragment.appendChild(createProductCard(product));
  }
  dom.catalogGrid.appendChild(fragment);
}

function clearFilters() {
  state.query = '';
  state.category = ALL_FILTER;
  state.tag = ALL_FILTER;
  dom.searchInput.value = '';
  renderFilters();
  renderCatalog();
}

function showLoadError() {
  dom.resultsCount.textContent = 'No se pudo cargar el catálogo.';
  dom.catalogGrid.hidden = true;
  dom.emptyState.hidden = true;
  dom.statusBanner.hidden = false;
  dom.statusBanner.classList.add('is-error');
  dom.statusMessage.textContent =
    'Ocurrió un problema al cargar los modelos del catálogo. Puedes reintentar o contactarnos directamente.';

  clearElement(dom.statusActions);
  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'btn btn-secondary';
  retryBtn.textContent = 'Reintentar';
  retryBtn.addEventListener('click', () => {
    void loadCatalog();
  });

  const fallbackLink = document.createElement('a');
  fallbackLink.className = 'btn btn-facebook';
  fallbackLink.href = 'https://www.facebook.com';
  fallbackLink.target = '_blank';
  fallbackLink.rel = 'noopener noreferrer';
  fallbackLink.textContent = 'Ir a Facebook';

  dom.statusActions.append(retryBtn, fallbackLink);
}

function hideStatusBanner() {
  dom.statusBanner.hidden = true;
  dom.statusBanner.classList.remove('is-error');
  dom.statusMessage.textContent = '';
  clearElement(dom.statusActions);
}

async function fetchJson(relativePath) {
  const response = await fetch(relativePath);
  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} al cargar ${relativePath}`);
  }
  return response.json();
}

async function loadCatalog() {
  hideStatusBanner();
  dom.resultsCount.textContent = 'Cargando modelos...';

  try {
    const [siteData, productsData] = await Promise.all([
      fetchJson('./data/site.json'),
      fetchJson('./data/products.json')
    ]);

    state.site = siteData;
    state.availableProducts = getAvailableProducts(productsData);

    applySiteMetadata(siteData);
    renderFilters();
    renderCatalog();
  } catch (error) {
    console.error('No se pudo inicializar el catálogo:', error);
    showLoadError();
  }
}

function bindEvents() {
  dom.searchInput.addEventListener('input', (event) => {
    state.query = event.target.value;
    renderCatalog();
  });

  dom.categorySelect.addEventListener('change', (event) => {
    state.category = event.target.value || ALL_FILTER;
    renderFilters();
    renderCatalog();
  });

  dom.tagSelect.addEventListener('change', (event) => {
    state.tag = event.target.value || ALL_FILTER;
    renderCatalog();
  });

  dom.toolbarClearBtn.addEventListener('click', clearFilters);
  dom.emptyClearBtn.addEventListener('click', clearFilters);

  dom.modalClose.addEventListener('click', () => {
    dom.modal.close();
  });

  dom.modal.addEventListener('click', (event) => {
    if (event.target === dom.modal) {
      dom.modal.close();
    }
  });
}

bindEvents();
void loadCatalog();
