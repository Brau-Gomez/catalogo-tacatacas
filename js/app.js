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
  siteHeader: document.getElementById('site-header'),
  brandName: document.getElementById('brand-name'),
  brandLocation: document.getElementById('brand-location'),
  brandTagline: document.getElementById('brand-tagline'),
  headerFacebook: document.getElementById('header-facebook'),
  headerWhatsapp: document.getElementById('header-whatsapp'),
  workshopWhatsapp: document.getElementById('workshop-whatsapp'),
  footerNote: document.getElementById('footer-note'),
  footerWhatsapp: document.getElementById('footer-whatsapp'),
  footerFacebook: document.getElementById('footer-facebook'),
  floatingWhatsapp: document.getElementById('floating-whatsapp'),
  searchInput: document.getElementById('search-input'),
  categoryFilterGroup: document.getElementById('category-filter-group'),
  categorySelect: document.getElementById('category-select'),
  tagFilterGroup: document.getElementById('tag-filter-group'),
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
  modalMetaLine: document.getElementById('modal-meta-line'),
  modalTitle: document.getElementById('modal-title'),
  modalPrice: document.getElementById('modal-price'),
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

function getCustomProjectWhatsAppUrl(site) {
  const phone = site?.whatsappNumber ?? '';
  return buildWhatsAppUrl(
    phone,
    'Hola, quiero cotizar un taca-taca fabricado a medida y consultar plazos de entrega.'
  );
}

function applySiteMetadata(site) {
  const brandName = site?.brandName || 'Taller Taca-Taca Chile';
  document.title = `${brandName} | Catálogo`;
  dom.brandName.textContent = brandName;
  dom.brandLocation.textContent = site?.location || '';
  dom.brandLocation.hidden = !site?.location;
  dom.brandTagline.textContent = site?.tagline || '';
  dom.brandTagline.hidden = !site?.tagline;
  dom.footerNote.textContent = site?.footerNote || brandName;

  const generalWaUrl = sanitizeExternalUrl(getGeneralWhatsAppUrl(site));
  const customWaUrl = sanitizeExternalUrl(getCustomProjectWhatsAppUrl(site));
  const fbUrl = sanitizeExternalUrl(site?.facebookUrl, 'https://www.facebook.com');

  dom.headerWhatsapp.href = generalWaUrl;
  dom.floatingWhatsapp.href = generalWaUrl;
  dom.emptyWhatsappLink.href = generalWaUrl;
  dom.footerWhatsapp.href = generalWaUrl;
  dom.workshopWhatsapp.href = customWaUrl;

  dom.headerFacebook.href = fbUrl;
  dom.footerFacebook.href = fbUrl;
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

function renderSegmentedTags(tags) {
  clearElement(dom.tagFilterGroup);

  const options = [ALL_FILTER, ...tags];
  const buttons = [];

  options.forEach((value, index) => {
    const isSelected = normalizeText(state.tag) === normalizeText(value);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'radio';
    btn.className = 'segmented-option';
    btn.setAttribute('aria-checked', String(isSelected));
    btn.tabIndex = isSelected ? 0 : -1;
    btn.textContent = value;

    btn.addEventListener('click', () => {
      if (state.tag === value) return;
      state.tag = value;
      renderFilters();
      renderCatalog();
    });

    btn.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
        return;
      }
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = (index + delta + options.length) % options.length;
      state.tag = options[nextIndex];
      renderFilters();
      renderCatalog();
      const nextBtn = dom.tagFilterGroup.children[nextIndex];
      if (nextBtn instanceof HTMLElement) {
        nextBtn.focus();
      }
    });

    buttons.push(btn);
    dom.tagFilterGroup.appendChild(btn);
  });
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

  if (showTags) {
    renderSegmentedTags(tags);
  } else {
    clearElement(dom.tagFilterGroup);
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

function populateMetaLine(container, product, { includeCategory = false } = {}) {
  clearElement(container);

  const badge = typeof product.badge === 'string' ? product.badge.trim() : '';
  const category =
    includeCategory && typeof product.category === 'string'
      ? product.category.trim()
      : '';
  const tags = Array.isArray(product.tags)
    ? product.tags
        .filter((tag) => typeof tag === 'string' && tag.trim().length > 0)
        .map((tag) => tag.trim())
    : [];

  const secondaryParts = [];
  if (category) {
    secondaryParts.push(category);
  }
  for (const tag of tags) {
    secondaryParts.push(tag);
  }

  if (!badge && secondaryParts.length === 0) {
    container.hidden = true;
    return;
  }

  container.hidden = false;

  if (badge) {
    const highlight = document.createElement('span');
    highlight.className = 'meta-highlight';
    highlight.textContent = badge;
    container.appendChild(highlight);
  }

  if (badge && secondaryParts.length > 0) {
    const sep = document.createElement('span');
    sep.className = 'meta-sep';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = ' · ';
    container.appendChild(sep);
  }

  if (secondaryParts.length > 0) {
    const rest = document.createElement('span');
    rest.className = 'meta-secondary';
    rest.textContent = secondaryParts.join(' · ');
    container.appendChild(rest);
  }
}

function setModalActiveImage(imagePath, productName, activeIndex, thumbButtons) {
  dom.modalMainImage.src = imagePath;
  dom.modalMainImage.alt = `${productName}, vista ${activeIndex + 1}`;
  thumbButtons.forEach((btn, idx) => {
    btn.setAttribute('aria-pressed', String(idx === activeIndex));
  });
}

function openProductModal(product) {
  if (!product) {
    return;
  }

  const name = product.name || 'Modelo de Taca-Taca';

  dom.modalTitle.textContent = name;
  dom.modalPrice.textContent = formatPrice(product.price);
  populateMetaLine(dom.modalMetaLine, product, { includeCategory: true });

  dom.modalDescription.textContent =
    product.description || 'Modelo fabricado a pedido en nuestro taller.';
  dom.modalDimensions.textContent =
    product.dimensions || 'Consultar medidas disponibles';
  dom.modalMaterials.textContent =
    product.materials || 'Consultar terminaciones y materiales';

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

function createWhatsAppIconSvg() {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('width', '17');
  svg.setAttribute('height', '17');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(svgNs, 'path');
  path.setAttribute(
    'd',
    'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.6 14.1c-.2.6-1.3 1.1-1.8 1.2-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.4-5.1-4.6-.1-.2-1.2-1.6-1.2-3 0-1.4.7-2.1 1-2.4.2-.2.5-.3.8-.3h.6c.2 0 .4 0 .6.5.2.6.8 1.9.8 2 .1.2.1.3 0 .5-.1.2-.2.3-.3.5l-.4.5c-.2.2-.3.4-.1.7.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.6 1.6.3.1.5.1.7-.1.2-.2.8-1 1-1.3.2-.3.4-.3.7-.2.3.1 1.8.8 2.1 1 .3.2.5.2.6.4.1.2.1.8-.1 1.4z'
  );
  svg.appendChild(path);
  return svg;
}

function createArrowIconSvg() {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(svgNs, 'path');
  path.setAttribute('d', 'M5 12h14m-6-6 6 6-6 6');
  svg.appendChild(path);
  return svg;
}

function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const name = product.name || 'Taca-Taca';
  const images = getProductImages(product);

  const mediaButton = document.createElement('button');
  mediaButton.type = 'button';
  mediaButton.className = 'card-media-btn';
  mediaButton.setAttribute('aria-label', `Ver ficha y fotos de ${name}`);
  mediaButton.addEventListener('click', () => openProductModal(product));

  if (images.length > 0) {
    const img = document.createElement('img');
    img.className = 'card-image';
    img.src = images[0];
    img.alt = name;
    img.loading = 'lazy';
    mediaButton.appendChild(img);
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

  const metaLine = document.createElement('p');
  metaLine.className = 'meta-line';
  populateMetaLine(metaLine, product);
  if (!metaLine.hidden) {
    body.appendChild(metaLine);
  }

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

  const footer = document.createElement('div');
  footer.className = 'card-footer';

  const detailsTrigger = document.createElement('button');
  detailsTrigger.type = 'button';
  detailsTrigger.className = 'card-detail-link';
  const detailsLabel = document.createElement('span');
  detailsLabel.textContent =
    images.length > 1 ? 'Ver fotos y medidas' : 'Ver ficha técnica';
  detailsTrigger.append(detailsLabel, createArrowIconSvg());
  detailsTrigger.addEventListener('click', () => openProductModal(product));

  const whatsappLink = document.createElement('a');
  whatsappLink.className = 'btn btn-primary card-cta';
  whatsappLink.target = '_blank';
  whatsappLink.rel = 'noopener noreferrer';
  whatsappLink.href = sanitizeExternalUrl(
    buildWhatsAppUrl(
      state.site?.whatsappNumber ?? '',
      buildProductWhatsAppMessage(name)
    )
  );
  const waText = document.createElement('span');
  waText.textContent = 'Cotizar por WhatsApp';
  whatsappLink.append(createWhatsAppIconSvg(), waText);

  footer.append(detailsTrigger, whatsappLink);
  body.appendChild(footer);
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
  retryBtn.className = 'btn btn-primary';
  retryBtn.textContent = 'Reintentar';
  retryBtn.addEventListener('click', () => {
    void loadCatalog();
  });

  const fallbackLink = document.createElement('a');
  fallbackLink.className = 'link-action';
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

function syncHeaderScrollState() {
  if (!dom.siteHeader) return;
  dom.siteHeader.classList.toggle('is-scrolled', window.scrollY > 10);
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

  window.addEventListener('scroll', syncHeaderScrollState, { passive: true });
  syncHeaderScrollState();
}

bindEvents();
void loadCatalog();
