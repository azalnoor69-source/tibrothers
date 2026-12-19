const productSelect = document.getElementById("product");
const orderForm = document.getElementById("orderForm");
const productCards = document.querySelectorAll(".product-card");
const qtyInput = document.getElementById("qty");
const unitModels = document.getElementById("unitModels");
const totalPrice = document.getElementById("totalPrice");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const productTotal = document.getElementById("productTotal");
const deliveryFee = document.getElementById("deliveryFee");
const submitOrder = document.getElementById("submitOrder");
const orderStatus = document.getElementById("orderStatus");
const floatingTotal = document.getElementById("floatingTotal");
const cart = [];
let unitDefaultProduct = productSelect?.value || "";
let currentDeliveryFee = null;
let shippingRequest;
let submitting = false;
let pendingRequestId = null;

const getBundleTotal = (quantity) => {
  const qty = Math.max(0, Number.parseInt(quantity, 10) || 0);
  const bundlesOfThree = Math.floor(qty / 3);
  const remainder = qty % 3;
  return bundlesOfThree * 159 + (remainder === 2 ? 119 : remainder === 1 ? 69 : 0);
};
const getCartQuantity = () => cart.reduce((total, item) => total + item.quantity, 0);
const formatDh = (amount) => `${amount} DH`;
const productColor = (product) => product === "Nike Red Beanie" ? "Rouge" : /White Beanie$/.test(product) ? "Blanc" : /Navy Beanie$/.test(product) ? "Navy" : "Noir";

const updateTotal = () => {
  const quantity = getCartQuantity();
  const itemsTotal = getBundleTotal(quantity);
  if (cartCount) cartCount.textContent = `${quantity} article${quantity === 1 ? "" : "s"}`;
  if (productTotal) productTotal.textContent = formatDh(itemsTotal);
  if (deliveryFee) deliveryFee.textContent = currentDeliveryFee === null ? "À confirmer" : formatDh(currentDeliveryFee);
  if (totalPrice) totalPrice.textContent = currentDeliveryFee === null ? "À confirmer" : formatDh(itemsTotal + currentDeliveryFee);
  if (floatingTotal) floatingTotal.textContent = !quantity ? "Panier vide" : currentDeliveryFee === null ? `${formatDh(itemsTotal)} + livraison` : formatDh(itemsTotal + currentDeliveryFee);
  if (submitOrder) submitOrder.disabled = !(quantity > 0 && currentDeliveryFee !== null && !submitting);
};

const renderCart = () => {
  if (!cartItems) return;
  cartItems.replaceChildren();
  if (!cart.length) {
    const empty = document.createElement("li");
    empty.className = "cart-empty";
    empty.textContent = "Votre panier est vide.";
    cartItems.append(empty);
  } else {
    cart.forEach((item, index) => {
      const row = document.createElement("li");
      row.className = "cart-item";
      const name = document.createElement("span");
      name.className = "cart-item-name";
      name.textContent = item.product;
      const detail = document.createElement("span");
      detail.className = "cart-item-detail";
      detail.textContent = `${item.color} · ${item.quantity} pièce${item.quantity === 1 ? "" : "s"}`;
      const remove = document.createElement("button");
      remove.className = "cart-remove";
      remove.type = "button";
      remove.dataset.removeItem = String(index);
      remove.setAttribute("aria-label", "Retirer cet article");
      remove.textContent = "×";
      row.append(name, detail, remove);
      cartItems.append(row);
    });
  }
  updateTotal();
};

const updateDeliveryFee = async () => {
  const city = document.getElementById("city")?.value.trim();
  shippingRequest?.abort();
  shippingRequest = null;
  currentDeliveryFee = null;
  if (orderStatus) orderStatus.textContent = city ? "Vérification des frais de livraison…" : "Les frais de livraison seront calculés selon la ville.";
  updateTotal();
  if (!city) return;
  const controller = new AbortController();
  shippingRequest = controller;
  try {
    const response = await fetch(`/api/shipping?city=${encodeURIComponent(city)}`, { signal: controller.signal });
    const result = await response.json();
    if (!response.ok || !result.available) {
      if (orderStatus) orderStatus.textContent = "Tarif de livraison non configuré pour cette ville.";
      return;
    }
    currentDeliveryFee = Number(result.fee);
    if (!Number.isFinite(currentDeliveryFee) || currentDeliveryFee < 0) currentDeliveryFee = null;
    if (orderStatus) orderStatus.textContent = currentDeliveryFee === null ? "Tarif de livraison indisponible." : "Tarif de livraison confirmé pour cette ville.";
  } catch (error) {
    if (error.name !== "AbortError" && orderStatus) orderStatus.textContent = "Impossible de vérifier la livraison. Réessayez.";
  }
  updateTotal();
};

const normalizeMoroccanPhone = (phone) => {
  const compact = phone.replace(/[\s()-]/g, "");
  if (/^0[5-7]\d{8}$/.test(compact)) return `+212${compact.slice(1)}`;
  if (/^\+212[5-7]\d{8}$/.test(compact)) return compact;
  return null;
};
const formatOrderMessage = (order) => {
  const items = order.items.map((item) => `• ${item.product} — ${item.color} × ${item.quantity}`).join("\n");
  return `Bonjour TI Brothers 👋\n\nCommande #${order.id}\n${items}\n\nArticles : ${order.productTotal} DH\nLivraison : ${order.deliveryFee} DH\nTotal : ${order.total} DH\n\nNom : ${order.customer.name}\nTéléphone : ${order.customer.phone}\nVille : ${order.customer.city}\nAdresse : ${order.customer.address}`;
};

document.querySelectorAll("[data-gallery-image]").forEach((thumb) => {
  thumb.addEventListener("click", () => {
    const gallery = thumb.closest(".product-gallery");
    const mainImage = gallery?.querySelector(".product-image img");
    if (!mainImage) return;
    mainImage.src = thumb.dataset.galleryImage;
    mainImage.alt = thumb.dataset.galleryAlt || "Photo du produit";
    gallery.querySelectorAll("[data-gallery-image]").forEach((item) => {
      const active = item === thumb;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
  });
});

const syncSelectedProduct = (selectedProduct) => {
  productCards.forEach((card) => {
    const name = card.querySelector(".small-btn")?.dataset.product || "";
    card.classList.toggle("is-selected", name === selectedProduct);
  });
};
productSelect?.addEventListener("change", () => {
  const previousProduct = unitDefaultProduct;
  unitModels?.querySelectorAll("select").forEach((select) => {
    if (select.value === previousProduct) select.value = productSelect.value;
  });
  unitDefaultProduct = productSelect.value;
  syncSelectedProduct(productSelect.value.trim());
});
productCards.forEach((card) => card.querySelector(".small-btn")?.addEventListener("click", () => {
  const name = card.querySelector(".small-btn")?.dataset.product;
  if (name && productSelect) {
    productSelect.value = name;
    productSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }
}));

document.getElementById("addToCart")?.addEventListener("click", () => {
  const quantity = Number.parseInt(qtyInput?.value, 10);
  const selectedProducts = Array.from(unitModels?.querySelectorAll("select") || [], (select) => select.value);
  if (!Number.isInteger(quantity) || quantity < 1 || selectedProducts.length !== quantity) return;
  selectedProducts.forEach((product) => {
    const color = productColor(product);
    const existing = cart.find((item) => item.product === product && item.color === color);
    if (existing) existing.quantity += 1;
    else cart.push({ product, color, quantity: 1 });
  });
  renderCart();
  if (orderStatus) orderStatus.textContent = `${quantity} modèle${quantity === 1 ? "" : "s"} ajouté${quantity === 1 ? "" : "s"} au panier.`;
});
cartItems?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-item]");
  if (!button) return;
  cart.splice(Number(button.dataset.removeItem), 1);
  renderCart();
});

let deliveryTimer;
document.getElementById("city")?.addEventListener("input", () => {
  currentDeliveryFee = null;
  updateTotal();
  if (orderStatus) orderStatus.textContent = "Vérification des frais de livraison…";
  window.clearTimeout(deliveryTimer);
  deliveryTimer = window.setTimeout(updateDeliveryFee, 350);
});
document.getElementById("city")?.addEventListener("change", updateDeliveryFee);

orderForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitting || !cart.length || currentDeliveryFee === null) return;
  const name = document.getElementById("name")?.value.trim() || "";
  const phoneInput = document.getElementById("phone");
  const phone = normalizeMoroccanPhone(phoneInput?.value.trim() || "");
  const city = document.getElementById("city")?.value.trim() || "";
  const address = document.getElementById("address")?.value.trim() || "";
  if (!phone) {
    phoneInput?.setCustomValidity("Saisissez un numéro mobile marocain valide.");
    phoneInput?.reportValidity();
    phoneInput?.addEventListener("input", () => phoneInput.setCustomValidity(""), { once: true });
    phoneInput?.focus();
    return;
  }
  submitting = true;
  updateTotal();
  if (orderStatus) orderStatus.textContent = "Enregistrement sécurisé de votre commande…";
  const whatsappWindow = window.open("about:blank", "_blank");
  pendingRequestId ||= window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientRequestId: pendingRequestId, customer: { name, phone, city, address }, items: cart }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "La commande n'a pas pu être enregistrée.");
    const order = result.order;
    pendingRequestId = null;
    const whatsappUrl = `https://wa.me/212640186093?text=${encodeURIComponent(formatOrderMessage(order))}`;
    if (whatsappWindow) whatsappWindow.location = whatsappUrl;
    else window.location.assign(whatsappUrl);
    cart.length = 0;
    orderForm.reset();
    renderCart();
    await updateDeliveryFee();
    if (orderStatus) orderStatus.textContent = `Commande #${order.id} enregistrée. WhatsApp va s'ouvrir.`;
  } catch (error) {
    if (whatsappWindow) whatsappWindow.close();
    if (orderStatus) orderStatus.textContent = error.message || "Une erreur est survenue. Réessayez.";
  } finally {
    submitting = false;
    updateTotal();
  }
});

const renderUnitModelSelectors = () => {
  if (!unitModels || !qtyInput || !productSelect) return;
  const previousSelections = Array.from(unitModels.querySelectorAll("select"), (select) => select.value);
  const quantity = Number.parseInt(qtyInput.value, 10) || 1;
  unitModels.replaceChildren();

  const heading = document.createElement("p");
  heading.className = "unit-models-heading";
  heading.textContent = "اختار موديل كل بونيه";
  unitModels.append(heading);

  for (let index = 0; index < quantity; index += 1) {
    const label = document.createElement("label");
    label.className = "unit-model";
    label.textContent = `البونيه ${index + 1}`;
    const select = document.createElement("select");
    select.setAttribute("aria-label", `موديل البونيه ${index + 1}`);
    Array.from(productSelect.options).forEach((option) => {
      const choice = document.createElement("option");
      choice.value = option.value;
      choice.textContent = option.textContent;
      select.append(choice);
    });
    select.value = previousSelections[index] || productSelect.value;
    label.append(select);
    unitModels.append(label);
    select.addEventListener("change", () => syncSelectedProduct(productSelect.value));
  }
};

qtyInput?.addEventListener("change", renderUnitModelSelectors);
productSelect?.addEventListener("change", renderUnitModelSelectors);
renderUnitModelSelectors();
renderCart();

const faqSearch = document.getElementById("faqSearch");
const faqItems = Array.from(document.querySelectorAll(".faq-item"));
const faqNoResults = document.getElementById("faqNoResults");

const normalizeFaqText = (value) => value
  .toLocaleLowerCase("ar")
  .normalize("NFD")
  .replace(/[\u064B-\u065F\u0670]/g, "")
  .replace(/[^\p{L}\p{N}\s]/gu, " ");

faqSearch?.addEventListener("input", () => {
  const query = normalizeFaqText(faqSearch.value.trim());
  let visibleCount = 0;

  faqItems.forEach((item) => {
    const searchableText = normalizeFaqText(`${item.querySelector("summary")?.textContent || ""} ${item.querySelector(".faq-answer")?.textContent || ""}`);
    const isMatch = !query || query.split(/\s+/).every((word) => searchableText.includes(word));
    item.hidden = !isMatch;
    if (isMatch) visibleCount += 1;
  });

  if (faqNoResults) faqNoResults.hidden = visibleCount !== 0;
});

const faqQuestionForm = document.getElementById("faqQuestionForm");
const faqFormStatus = document.getElementById("faqFormStatus");

faqQuestionForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = document.getElementById("faqName")?.value.trim() || "";
  const contact = document.getElementById("faqContact")?.value.trim() || "";
  const question = document.getElementById("faqQuestion")?.value.trim() || "";
  if (!name || !contact || !question) return;

  const message = `السلام عليكم TI Brothers 👋\n\nالاسم: ${name}\nالتواصل: ${contact}\n\nالسؤال: ${question}`;
  const whatsappUrl = `https://wa.me/212640186093?text=${encodeURIComponent(message)}`;

  if (faqFormStatus) faqFormStatus.textContent = "تم تجهيز سؤالك — غادي يتفتح الواتساب للإرسال.";
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  faqQuestionForm.reset();
});
const productSelect = document.getElementById("product");
const orderForm = document.getElementById("orderForm");
const productCards = document.querySelectorAll(".product-card");
const qtyInput = document.getElementById("qty");
const unitModels = document.getElementById("unitModels");
const totalPrice = document.getElementById("totalPrice");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const productTotal = document.getElementById("productTotal");
const deliveryFee = document.getElementById("deliveryFee");
const submitOrder = document.getElementById("submitOrder");
const orderStatus = document.getElementById("orderStatus");
const floatingTotal = document.getElementById("floatingTotal");
const cart = [];
let unitDefaultProduct = productSelect?.value || "";
let currentDeliveryFee = null;
let shippingRequest;
let submitting = false;
let pendingRequestId = null;

const getBundleTotal = (quantity) => {
  const qty = Math.max(0, Number.parseInt(quantity, 10) || 0);
  const bundlesOfThree = Math.floor(qty / 3);
  const remainder = qty % 3;
  return bundlesOfThree * 159 + (remainder === 2 ? 119 : remainder === 1 ? 69 : 0);
};
const getCartQuantity = () => cart.reduce((total, item) => total + item.quantity, 0);
const formatDh = (amount) => `${amount} DH`;
const productColor = (product) => product === "Nike Red Beanie" ? "Rouge" : /White Beanie$/.test(product) ? "Blanc" : /Navy Beanie$/.test(product) ? "Navy" : "Noir";

const updateTotal = () => {
  const quantity = getCartQuantity();
  const itemsTotal = getBundleTotal(quantity);
  if (cartCount) cartCount.textContent = `${quantity} article${quantity === 1 ? "" : "s"}`;
  if (productTotal) productTotal.textContent = formatDh(itemsTotal);
  if (deliveryFee) deliveryFee.textContent = currentDeliveryFee === null ? "À confirmer" : formatDh(currentDeliveryFee);
  if (totalPrice) totalPrice.textContent = currentDeliveryFee === null ? "À confirmer" : formatDh(itemsTotal + currentDeliveryFee);
  if (floatingTotal) floatingTotal.textContent = !quantity ? "Panier vide" : currentDeliveryFee === null ? `${formatDh(itemsTotal)} + livraison` : formatDh(itemsTotal + currentDeliveryFee);
  if (submitOrder) submitOrder.disabled = !(quantity > 0 && currentDeliveryFee !== null && !submitting);
};

const renderCart = () => {
  if (!cartItems) return;
  cartItems.replaceChildren();
  if (!cart.length) {
    const empty = document.createElement("li");
    empty.className = "cart-empty";
    empty.textContent = "Votre panier est vide.";
    cartItems.append(empty);
  } else {
    cart.forEach((item, index) => {
      const row = document.createElement("li");
      row.className = "cart-item";
      const name = document.createElement("span");
      name.className = "cart-item-name";
      name.textContent = item.product;
      const detail = document.createElement("span");
      detail.className = "cart-item-detail";
      detail.textContent = `${item.color} · ${item.quantity} pièce${item.quantity === 1 ? "" : "s"}`;
      const remove = document.createElement("button");
      remove.className = "cart-remove";
      remove.type = "button";
      remove.dataset.removeItem = String(index);
      remove.setAttribute("aria-label", "Retirer cet article");
      remove.textContent = "×";
      row.append(name, detail, remove);
      cartItems.append(row);
    });
  }
  updateTotal();
};

const updateDeliveryFee = async () => {
  const city = document.getElementById("city")?.value.trim();
  shippingRequest?.abort();
  shippingRequest = null;
  currentDeliveryFee = null;
  if (orderStatus) orderStatus.textContent = city ? "Vérification des frais de livraison…" : "Les frais de livraison seront calculés selon la ville.";
  updateTotal();
  if (!city) return;
  const controller = new AbortController();
  shippingRequest = controller;
  try {
    const response = await fetch(`/api/shipping?city=${encodeURIComponent(city)}`, { signal: controller.signal });
    const result = await response.json();
    if (!response.ok || !result.available) {
      if (orderStatus) orderStatus.textContent = "Tarif de livraison non configuré pour cette ville.";
      return;
    }
    currentDeliveryFee = Number(result.fee);
    if (!Number.isFinite(currentDeliveryFee) || currentDeliveryFee < 0) currentDeliveryFee = null;
    if (orderStatus) orderStatus.textContent = currentDeliveryFee === null ? "Tarif de livraison indisponible." : "Tarif de livraison confirmé pour cette ville.";
  } catch (error) {
    if (error.name !== "AbortError" && orderStatus) orderStatus.textContent = "Impossible de vérifier la livraison. Réessayez.";
  }
  updateTotal();
};

const normalizeMoroccanPhone = (phone) => {
  const compact = String(phone).replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  if (/^0[5-7]\d{8}$/.test(compact)) return compact;
  if (/^212[5-7]\d{8}$/.test(compact)) return `0${compact.slice(3)}`;
  if (/^\+212[5-7]\d{8}$/.test(compact)) return `0${compact.slice(4)}`;
  return null;
};
const formatOrderMessage = (order) => {
  const items = order.items.map((item) => `• ${item.product} — ${item.color} × ${item.quantity}`).join("\n");
  return `Bonjour TI Brothers 👋\n\nCommande #${order.id}\n${items}\n\nArticles : ${order.productTotal} DH\nLivraison : ${order.deliveryFee} DH\nTotal : ${order.total} DH\n\nNom : ${order.customer.name}\nTéléphone : ${order.customer.phone}\nVille : ${order.customer.city}\nAdresse : ${order.customer.address}`;
};

document.querySelectorAll("[data-gallery-image]").forEach((thumb) => {
  thumb.addEventListener("click", () => {
    const gallery = thumb.closest(".product-gallery");
    const mainImage = gallery?.querySelector(".product-image img");
    if (!mainImage) return;
    mainImage.src = thumb.dataset.galleryImage;
    mainImage.alt = thumb.dataset.galleryAlt || "Photo du produit";
    gallery.querySelectorAll("[data-gallery-image]").forEach((item) => {
      const active = item === thumb;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
  });
});

const syncSelectedProduct = (selectedProduct) => {
  productCards.forEach((card) => {
    const name = card.querySelector(".small-btn")?.dataset.product || "";
    card.classList.toggle("is-selected", name === selectedProduct);
  });
};
productSelect?.addEventListener("change", () => {
  const previousProduct = unitDefaultProduct;
  unitModels?.querySelectorAll("select").forEach((select) => {
    if (select.value === previousProduct) select.value = productSelect.value;
  });
  unitDefaultProduct = productSelect.value;
  syncSelectedProduct(productSelect.value.trim());
});
productCards.forEach((card) => card.querySelector(".small-btn")?.addEventListener("click", () => {
  const name = card.querySelector(".small-btn")?.dataset.product;
  if (name && productSelect) {
    productSelect.value = name;
    productSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }
}));

document.getElementById("addToCart")?.addEventListener("click", () => {
  const quantity = Number.parseInt(qtyInput?.value, 10);
  const selectedProducts = Array.from(unitModels?.querySelectorAll("select") || [], (select) => select.value);
  if (!Number.isInteger(quantity) || quantity < 1 || selectedProducts.length !== quantity) return;
  selectedProducts.forEach((product) => {
    const color = productColor(product);
    const existing = cart.find((item) => item.product === product && item.color === color);
    if (existing) existing.quantity += 1;
    else cart.push({ product, color, quantity: 1 });
  });
  renderCart();
  if (orderStatus) orderStatus.textContent = `${quantity} modèle${quantity === 1 ? "" : "s"} ajouté${quantity === 1 ? "" : "s"} au panier.`;
});
cartItems?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-item]");
  if (!button) return;
  cart.splice(Number(button.dataset.removeItem), 1);
  renderCart();
});

let deliveryTimer;
document.getElementById("city")?.addEventListener("input", () => {
  currentDeliveryFee = null;
  updateTotal();
  if (orderStatus) orderStatus.textContent = "Vérification des frais de livraison…";
  window.clearTimeout(deliveryTimer);
  deliveryTimer = window.setTimeout(updateDeliveryFee, 350);
});
document.getElementById("city")?.addEventListener("change", updateDeliveryFee);

orderForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitting || !cart.length || currentDeliveryFee === null) return;
  const name = document.getElementById("name")?.value.trim() || "";
  const phoneInput = document.getElementById("phone");
  const phone = normalizeMoroccanPhone(phoneInput?.value.trim() || "");
  const city = document.getElementById("city")?.value.trim() || "";
  const address = document.getElementById("address")?.value.trim() || "";
  if (!phone) {
    phoneInput?.setCustomValidity("Saisissez un numéro mobile marocain valide.");
    phoneInput?.reportValidity();
    phoneInput?.addEventListener("input", () => phoneInput.setCustomValidity(""), { once: true });
    phoneInput?.focus();
    return;
  }
  submitting = true;
  updateTotal();
  if (orderStatus) orderStatus.textContent = "Enregistrement sécurisé de votre commande…";
  const whatsappWindow = window.open("about:blank", "_blank");
  pendingRequestId ||= window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientRequestId: pendingRequestId, customer: { name, phone, city, address }, items: cart }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "La commande n'a pas pu être enregistrée.");
    const order = result.order;
    pendingRequestId = null;
    const whatsappUrl = `https://wa.me/212640186093?text=${encodeURIComponent(formatOrderMessage(order))}`;
    if (whatsappWindow) whatsappWindow.location = whatsappUrl;
    else window.location.assign(whatsappUrl);
    cart.length = 0;
    orderForm.reset();
    renderCart();
    await updateDeliveryFee();
    if (orderStatus) orderStatus.textContent = `Commande #${order.id} enregistrée. WhatsApp va s'ouvrir.`;
  } catch (error) {
    if (whatsappWindow) whatsappWindow.close();
    if (orderStatus) orderStatus.textContent = error.message || "Une erreur est survenue. Réessayez.";
  } finally {
    submitting = false;
    updateTotal();
  }
});

const renderUnitModelSelectors = () => {
  if (!unitModels || !qtyInput || !productSelect) return;
  const previousSelections = Array.from(unitModels.querySelectorAll("select"), (select) => select.value);
  const quantity = Number.parseInt(qtyInput.value, 10) || 1;
  unitModels.replaceChildren();

  const heading = document.createElement("p");
  heading.className = "unit-models-heading";
  heading.textContent = "اختار موديل كل بونيه";
  unitModels.append(heading);

  for (let index = 0; index < quantity; index += 1) {
    const label = document.createElement("label");
    label.className = "unit-model";
    label.textContent = `البونيه ${index + 1}`;
    const select = document.createElement("select");
    select.setAttribute("aria-label", `موديل البونيه ${index + 1}`);
    Array.from(productSelect.options).forEach((option) => {
      const choice = document.createElement("option");
      choice.value = option.value;
      choice.textContent = option.textContent;
      select.append(choice);
    });
    select.value = previousSelections[index] || productSelect.value;
    label.append(select);
    unitModels.append(label);
    select.addEventListener("change", () => syncSelectedProduct(productSelect.value));
  }
};

qtyInput?.addEventListener("change", renderUnitModelSelectors);
productSelect?.addEventListener("change", renderUnitModelSelectors);
renderUnitModelSelectors();
renderCart();

const faqSearch = document.getElementById("faqSearch");
const faqItems = Array.from(document.querySelectorAll(".faq-item"));
const faqNoResults = document.getElementById("faqNoResults");

const normalizeFaqText = (value) => value
  .toLocaleLowerCase("ar")
  .normalize("NFD")
  .replace(/[\u064B-\u065F\u0670]/g, "")
  .replace(/[^\p{L}\p{N}\s]/gu, " ");

faqSearch?.addEventListener("input", () => {
  const query = normalizeFaqText(faqSearch.value.trim());
  let visibleCount = 0;

  faqItems.forEach((item) => {
    const searchableText = normalizeFaqText(`${item.querySelector("summary")?.textContent || ""} ${item.querySelector(".faq-answer")?.textContent || ""}`);
    const isMatch = !query || query.split(/\s+/).every((word) => searchableText.includes(word));
    item.hidden = !isMatch;
    if (isMatch) visibleCount += 1;
  });

  if (faqNoResults) faqNoResults.hidden = visibleCount !== 0;
});

const faqQuestionForm = document.getElementById("faqQuestionForm");
const faqFormStatus = document.getElementById("faqFormStatus");

faqQuestionForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = document.getElementById("faqName")?.value.trim() || "";
  const contact = document.getElementById("faqContact")?.value.trim() || "";
  const question = document.getElementById("faqQuestion")?.value.trim() || "";
  if (!name || !contact || !question) return;

  const message = `السلام عليكم TI Brothers 👋\n\nالاسم: ${name}\nالتواصل: ${contact}\n\nالسؤال: ${question}`;
  const whatsappUrl = `https://wa.me/212640186093?text=${encodeURIComponent(message)}`;

  if (faqFormStatus) faqFormStatus.textContent = "تم تجهيز سؤالك — غادي يتفتح الواتساب للإرسال.";
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  faqQuestionForm.reset();
});
const productSelect = document.getElementById("product");
const orderForm = document.getElementById("orderForm");
const productCards = document.querySelectorAll(".product-card");
const qtyInput = document.getElementById("qty");
const unitModels = document.getElementById("unitModels");
const totalPrice = document.getElementById("totalPrice");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const productTotal = document.getElementById("productTotal");
const deliveryFee = document.getElementById("deliveryFee");
const submitOrder = document.getElementById("submitOrder");
const orderStatus = document.getElementById("orderStatus");
const floatingTotal = document.getElementById("floatingTotal");
const cart = [];
let unitDefaultProduct = productSelect?.value || "";
let currentDeliveryFee = null;
let shippingRequest;
let submitting = false;
let pendingRequestId = null;

const getBundleTotal = (quantity) => {
  const qty = Math.max(0, Number.parseInt(quantity, 10) || 0);
  const bundlesOfThree = Math.floor(qty / 3);
  const remainder = qty % 3;
  return bundlesOfThree * 159 + (remainder === 2 ? 119 : remainder === 1 ? 69 : 0);
};
const getCartQuantity = () => cart.reduce((total, item) => total + item.quantity, 0);
const formatDh = (amount) => `${amount} DH`;
const productColor = (product) => product === "Nike Red Beanie" ? "Rouge" : /White Beanie$/.test(product) ? "Blanc" : /Navy Beanie$/.test(product) ? "Navy" : "Noir";

const updateTotal = () => {
  const quantity = getCartQuantity();
  const itemsTotal = getBundleTotal(quantity);
  if (cartCount) cartCount.textContent = `${quantity} article${quantity === 1 ? "" : "s"}`;
  if (productTotal) productTotal.textContent = formatDh(itemsTotal);
  if (deliveryFee) deliveryFee.textContent = currentDeliveryFee === null ? "À confirmer" : formatDh(currentDeliveryFee);
  if (totalPrice) totalPrice.textContent = currentDeliveryFee === null ? "À confirmer" : formatDh(itemsTotal + currentDeliveryFee);
  if (floatingTotal) floatingTotal.textContent = !quantity ? "Panier vide" : currentDeliveryFee === null ? `${formatDh(itemsTotal)} + livraison` : formatDh(itemsTotal + currentDeliveryFee);
  if (submitOrder) submitOrder.disabled = !(quantity > 0 && currentDeliveryFee !== null && !submitting);
};

const renderCart = () => {
  if (!cartItems) return;
  cartItems.replaceChildren();
  if (!cart.length) {
    const empty = document.createElement("li");
    empty.className = "cart-empty";
    empty.textContent = "Votre panier est vide.";
    cartItems.append(empty);
  } else {
    cart.forEach((item, index) => {
      const row = document.createElement("li");
      row.className = "cart-item";
      const name = document.createElement("span");
      name.className = "cart-item-name";
      name.textContent = item.product;
      const detail = document.createElement("span");
      detail.className = "cart-item-detail";
      detail.textContent = `${item.color} · ${item.quantity} pièce${item.quantity === 1 ? "" : "s"}`;
      const remove = document.createElement("button");
      remove.className = "cart-remove";
      remove.type = "button";
      remove.dataset.removeItem = String(index);
      remove.setAttribute("aria-label", "Retirer cet article");
      remove.textContent = "×";
      row.append(name, detail, remove);
      cartItems.append(row);
    });
  }
  updateTotal();
};

const updateDeliveryFee = async () => {
  const city = document.getElementById("city")?.value.trim();
  shippingRequest?.abort();
  shippingRequest = null;
  currentDeliveryFee = null;
  if (orderStatus) orderStatus.textContent = city ? "Vérification des frais de livraison…" : "Les frais de livraison seront calculés selon la ville.";
  updateTotal();
  if (!city) return;
  const controller = new AbortController();
  shippingRequest = controller;
  try {
    const response = await fetch(`/api/shipping?city=${encodeURIComponent(city)}`, { signal: controller.signal });
    const result = await response.json();
    if (!response.ok || !result.available) {
      if (orderStatus) orderStatus.textContent = "Tarif de livraison non configuré pour cette ville.";
      return;
    }
    currentDeliveryFee = Number(result.fee);
    if (!Number.isFinite(currentDeliveryFee) || currentDeliveryFee < 0) currentDeliveryFee = null;
    if (orderStatus) orderStatus.textContent = currentDeliveryFee === null ? "Tarif de livraison indisponible." : "Tarif de livraison confirmé pour cette ville.";
  } catch (error) {
    if (error.name !== "AbortError" && orderStatus) orderStatus.textContent = "Impossible de vérifier la livraison. Réessayez.";
  }
  updateTotal();
};

const normalizeMoroccanPhone = (phone) => {
  const compact = phone.replace(/[\s()-]/g, "");
  if (/^0[5-7]\d{8}$/.test(compact)) return `+212${compact.slice(1)}`;
  if (/^\+212[5-7]\d{8}$/.test(compact)) return compact;
  return null;
};
const formatOrderMessage = (order) => {
  const items = order.items.map((item) => `• ${item.product} — ${item.color} × ${item.quantity}`).join("\n");
  return `Bonjour TI Brothers 👋\n\nCommande #${order.id}\n${items}\n\nArticles : ${order.productTotal} DH\nLivraison : ${order.deliveryFee} DH\nTotal : ${order.total} DH\n\nNom : ${order.customer.name}\nTéléphone : ${order.customer.phone}\nVille : ${order.customer.city}\nAdresse : ${order.customer.address}`;
};

document.querySelectorAll("[data-gallery-image]").forEach((thumb) => {
  thumb.addEventListener("click", () => {
    const gallery = thumb.closest(".product-gallery");
    const mainImage = gallery?.querySelector(".product-image img");
    if (!mainImage) return;
    mainImage.src = thumb.dataset.galleryImage;
    mainImage.alt = thumb.dataset.galleryAlt || "Photo du produit";
    gallery.querySelectorAll("[data-gallery-image]").forEach((item) => {
      const active = item === thumb;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
  });
});

const syncSelectedProduct = (selectedProduct) => {
  productCards.forEach((card) => {
    const name = card.querySelector(".small-btn")?.dataset.product || "";
    card.classList.toggle("is-selected", name === selectedProduct);
  });
};
productSelect?.addEventListener("change", () => {
  const previousProduct = unitDefaultProduct;
  unitModels?.querySelectorAll("select").forEach((select) => {
    if (select.value === previousProduct) select.value = productSelect.value;
  });
  unitDefaultProduct = productSelect.value;
  syncSelectedProduct(productSelect.value.trim());
});
productCards.forEach((card) => card.querySelector(".small-btn")?.addEventListener("click", () => {
  const name = card.querySelector(".small-btn")?.dataset.product;
  if (name && productSelect) {
    productSelect.value = name;
    productSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }
}));

document.getElementById("addToCart")?.addEventListener("click", () => {
  const quantity = Number.parseInt(qtyInput?.value, 10);
  const selectedProducts = Array.from(unitModels?.querySelectorAll("select") || [], (select) => select.value);
  if (!Number.isInteger(quantity) || quantity < 1 || selectedProducts.length !== quantity) return;
  selectedProducts.forEach((product) => {
    const color = productColor(product);
    const existing = cart.find((item) => item.product === product && item.color === color);
    if (existing) existing.quantity += 1;
    else cart.push({ product, color, quantity: 1 });
  });
  renderCart();
  if (orderStatus) orderStatus.textContent = `${quantity} modèle${quantity === 1 ? "" : "s"} ajouté${quantity === 1 ? "" : "s"} au panier.`;
});
cartItems?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-item]");
  if (!button) return;
  cart.splice(Number(button.dataset.removeItem), 1);
  renderCart();
});

let deliveryTimer;
document.getElementById("city")?.addEventListener("input", () => {
  currentDeliveryFee = null;
  updateTotal();
  if (orderStatus) orderStatus.textContent = "Vérification des frais de livraison…";
  window.clearTimeout(deliveryTimer);
  deliveryTimer = window.setTimeout(updateDeliveryFee, 350);
});
document.getElementById("city")?.addEventListener("change", updateDeliveryFee);

orderForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitting || !cart.length || currentDeliveryFee === null) return;
  const name = document.getElementById("name")?.value.trim() || "";
  const phoneInput = document.getElementById("phone");
  const phone = normalizeMoroccanPhone(phoneInput?.value.trim() || "");
  const city = document.getElementById("city")?.value.trim() || "";
  const address = document.getElementById("address")?.value.trim() || "";
  if (!phone) {
    phoneInput?.setCustomValidity("Saisissez un numéro mobile marocain valide.");
    phoneInput?.reportValidity();
    phoneInput?.addEventListener("input", () => phoneInput.setCustomValidity(""), { once: true });
    phoneInput?.focus();
    return;
  }
  submitting = true;
  updateTotal();
  if (orderStatus) orderStatus.textContent = "Enregistrement sécurisé de votre commande…";
  const whatsappWindow = window.open("about:blank", "_blank");
  pendingRequestId ||= window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientRequestId: pendingRequestId, customer: { name, phone, city, address }, items: cart }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "La commande n'a pas pu être enregistrée.");
    const order = result.order;
    pendingRequestId = null;
    const whatsappUrl = `https://wa.me/212640186093?text=${encodeURIComponent(formatOrderMessage(order))}`;
    if (whatsappWindow) whatsappWindow.location = whatsappUrl;
    else window.location.assign(whatsappUrl);
    cart.length = 0;
    orderForm.reset();
    renderCart();
    await updateDeliveryFee();
    if (orderStatus) orderStatus.textContent = `Commande #${order.id} enregistrée. WhatsApp va s'ouvrir.`;
  } catch (error) {
    if (whatsappWindow) whatsappWindow.close();
    if (orderStatus) orderStatus.textContent = error.message || "Une erreur est survenue. Réessayez.";
  } finally {
    submitting = false;
    updateTotal();
  }
});

const renderUnitModelSelectors = () => {
  if (!unitModels || !qtyInput || !productSelect) return;
  const previousSelections = Array.from(unitModels.querySelectorAll("select"), (select) => select.value);
  const quantity = Number.parseInt(qtyInput.value, 10) || 1;
  unitModels.replaceChildren();

  const heading = document.createElement("p");
  heading.className = "unit-models-heading";
  heading.textContent = "اختار موديل كل بونيه";
  unitModels.append(heading);

  for (let index = 0; index < quantity; index += 1) {
    const label = document.createElement("label");
    label.className = "unit-model";
    label.textContent = `البونيه ${index + 1}`;
    const select = document.createElement("select");
    select.setAttribute("aria-label", `موديل البونيه ${index + 1}`);
    Array.from(productSelect.options).forEach((option) => {
      const choice = document.createElement("option");
      choice.value = option.value;
      choice.textContent = option.textContent;
      select.append(choice);
    });
    select.value = previousSelections[index] || productSelect.value;
    label.append(select);
    unitModels.append(label);
    select.addEventListener("change", () => syncSelectedProduct(productSelect.value));
  }
};

qtyInput?.addEventListener("change", renderUnitModelSelectors);
productSelect?.addEventListener("change", renderUnitModelSelectors);
renderUnitModelSelectors();
renderCart();

const faqSearch = document.getElementById("faqSearch");
const faqItems = Array.from(document.querySelectorAll(".faq-item"));
const faqNoResults = document.getElementById("faqNoResults");

const normalizeFaqText = (value) => value
  .toLocaleLowerCase("ar")
  .normalize("NFD")
  .replace(/[\u064B-\u065F\u0670]/g, "")
  .replace(/[^\p{L}\p{N}\s]/gu, " ");

faqSearch?.addEventListener("input", () => {
  const query = normalizeFaqText(faqSearch.value.trim());
  let visibleCount = 0;

  faqItems.forEach((item) => {
    const searchableText = normalizeFaqText(`${item.querySelector("summary")?.textContent || ""} ${item.querySelector(".faq-answer")?.textContent || ""}`);
    const isMatch = !query || query.split(/\s+/).every((word) => searchableText.includes(word));
    item.hidden = !isMatch;
    if (isMatch) visibleCount += 1;
  });

  if (faqNoResults) faqNoResults.hidden = visibleCount !== 0;
});

const faqQuestionForm = document.getElementById("faqQuestionForm");
const faqFormStatus = document.getElementById("faqFormStatus");

faqQuestionForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = document.getElementById("faqName")?.value.trim() || "";
  const contact = document.getElementById("faqContact")?.value.trim() || "";
  const question = document.getElementById("faqQuestion")?.value.trim() || "";
  if (!name || !contact || !question) return;

  const message = `السلام عليكم TI Brothers 👋\n\nالاسم: ${name}\nالتواصل: ${contact}\n\nالسؤال: ${question}`;
  const whatsappUrl = `https://wa.me/212640186093?text=${encodeURIComponent(message)}`;

  if (faqFormStatus) faqFormStatus.textContent = "تم تجهيز سؤالك — غادي يتفتح الواتساب للإرسال.";
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  faqQuestionForm.reset();
});
