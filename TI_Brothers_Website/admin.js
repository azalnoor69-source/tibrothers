const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const dashboardMessage = document.getElementById("dashboardMessage");
const logoutButton = document.getElementById("logoutButton");
const ordersTable = document.getElementById("ordersTable");
const ratesList = document.getElementById("ratesList");
let config;
let accessToken = sessionStorage.getItem("ti-admin-access");
let refreshToken = sessionStorage.getItem("ti-admin-refresh");
let allOrders = [];

const setMessage = (element, message, isError = false) => {
  element.textContent = message;
  element.classList.toggle("error", isError);
};

const authFetch = async (path, options = {}) => {
  const response = await fetch(path, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
  });
  if (response.status !== 401 || !refreshToken) return response;

  const refreshed = await fetch(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: config.anonKey },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!refreshed.ok) {
    logout();
    throw new Error("Session expirée. Connectez-vous à nouveau.");
  }
  const session = await refreshed.json();
  storeSession(session);
  return fetch(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${accessToken}` } });
};

const storeSession = (session) => {
  accessToken = session.access_token;
  refreshToken = session.refresh_token;
  sessionStorage.setItem("ti-admin-access", accessToken);
  sessionStorage.setItem("ti-admin-refresh", refreshToken);
};

const logout = () => {
  sessionStorage.removeItem("ti-admin-access");
  sessionStorage.removeItem("ti-admin-refresh");
  accessToken = null;
  refreshToken = null;
  dashboard.hidden = true;
  loginPanel.hidden = false;
  logoutButton.hidden = true;
};

const statusNames = { new: "Nouvelle", confirmed: "Confirmée", shipped: "Expédiée", delivered: "Livrée", cancelled: "Annulée" };

const renderOrders = () => {
  const search = document.getElementById("searchOrders").value.trim().toLocaleLowerCase("fr-MA");
  const status = document.getElementById("statusFilter").value;
  const filtered = allOrders.filter((order) => {
    const matchesSearch = `${order.customer_name} ${order.customer_phone}`.toLocaleLowerCase("fr-MA").includes(search);
    return matchesSearch && (!status || order.status === status);
  });
  ordersTable.replaceChildren();

  if (!filtered.length) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="6" class="empty-state">Aucune commande ne correspond.</td>';
    ordersTable.append(row);
    return;
  }

  filtered.forEach((order) => {
    const row = document.createElement("tr");
    const date = new Date(order.created_at).toLocaleString("fr-MA", { dateStyle: "medium", timeStyle: "short" });
    const items = (order.items || []).map((item) => `${item.product} · ${item.color} × ${item.quantity}`).join("\n");
    row.innerHTML = `<td></td><td><strong class="customer-name"></strong><span class="customer-details"></span></td><td><span class="order-items"></span></td><td><strong></strong><span></span></td><td><select aria-label="Statut de la commande"></select></td><td><a class="contact-link" target="_blank" rel="noopener">WhatsApp ↗</a></td>`;
    row.cells[0].textContent = date;
    row.querySelector(".customer-name").textContent = order.customer_name;
    row.querySelector(".customer-details").textContent = `${order.customer_phone} · ${order.customer_city}\n${order.customer_address}`;
    row.querySelector(".order-items").textContent = items;
    row.cells[3].querySelector("strong").textContent = `${order.total} DH`;
    row.cells[3].querySelector("span").textContent = `Articles ${order.product_total} + livraison ${order.delivery_fee} DH`;

    const select = row.querySelector("select");
    Object.entries(statusNames).forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = order.status === value;
      select.append(option);
    });
    select.addEventListener("change", () => changeStatus(order.id, select.value));

    const contact = row.querySelector(".contact-link");
    const localPhone = String(order.customer_phone || "").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
    const internationalPhone = /^0[5-7]\d{8}$/.test(localPhone)
      ? `212${localPhone.slice(1)}`
      : /^\+?212[5-7]\d{8}$/.test(localPhone)
        ? localPhone.replace(/^\+/, "")
        : localPhone.replace(/^\+/, "");
    contact.href = `https://wa.me/${internationalPhone}`;
    ordersTable.append(row);
  });
};

const loadOrders = async () => {
  setMessage(dashboardMessage, "Chargement des commandes…");
  try {
    const response = await authFetch("/api/orders");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Impossible de charger les commandes.");
    allOrders = result.orders;
    renderOrders();
    setMessage(dashboardMessage, `${allOrders.length} commande${allOrders.length === 1 ? "" : "s"}`);
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
};

const changeStatus = async (id, status) => {
  try {
    const response = await authFetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Modification du statut impossible.");
    const order = allOrders.find((item) => item.id === id);
    if (order) order.status = result.order.status;
    renderOrders();
    setMessage(dashboardMessage, `Commande mise à jour : ${statusNames[status]}.`);
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
    await loadOrders();
  }
};

const loadRates = async () => {
  try {
    const response = await authFetch("/api/admin/shipping");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Impossible de charger les tarifs.");
    ratesList.replaceChildren();
    if (!result.rates.length) {
      const empty = document.createElement("li");
      empty.className = "empty-state";
      empty.textContent = "Aucun tarif configuré.";
      ratesList.append(empty);
      return;
    }
    result.rates.forEach((rate) => {
      const row = document.createElement("li");
      row.className = "rate-row";
      row.innerHTML = "<strong></strong><span></span><button type=\"button\">Supprimer</button>";
      row.querySelector("strong").textContent = rate.city_name;
      row.querySelector("span").textContent = `${rate.fee_dh} DH · ${rate.active ? "Actif" : "Désactivé"}`;
      row.querySelector("button").addEventListener("click", () => deleteRate(rate.city_name));
      ratesList.append(row);
    });
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
};

const deleteRate = async (city) => {
  if (!window.confirm(`Supprimer le tarif de ${city} ?`)) return;
  try {
    const response = await authFetch(`/api/admin/shipping?city=${encodeURIComponent(city)}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Suppression impossible.");
    await loadRates();
    setMessage(dashboardMessage, `Tarif supprimé pour ${city}.`);
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
};

const showDashboard = async () => {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  logoutButton.hidden = false;
  await Promise.all([loadOrders(), loadRates()]);
};

document.getElementById("searchOrders").addEventListener("input", renderOrders);
document.getElementById("statusFilter").addEventListener("change", renderOrders);
document.getElementById("refreshButton").addEventListener("click", () => Promise.all([loadOrders(), loadRates()]));
logoutButton.addEventListener("click", logout);

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(loginMessage, "Connexion…");
  try {
    const response = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: config.anonKey },
      body: JSON.stringify({ email: document.getElementById("email").value.trim(), password: document.getElementById("password").value }),
    });
    const session = await response.json();
    if (!response.ok) throw new Error(session.msg || "Identifiants invalides ou compte non configuré.");
    storeSession(session);
    await showDashboard();
  } catch (error) {
    setMessage(loginMessage, error.message, true);
  }
});

document.getElementById("rateForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    const response = await authFetch("/api/admin/shipping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityName: document.getElementById("rateCity").value.trim(),
        fee: Number(document.getElementById("rateFee").value),
        active: document.getElementById("rateActive").checked,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Enregistrement du tarif impossible.");
    event.currentTarget.reset();
    document.getElementById("rateActive").checked = true;
    await loadRates();
    setMessage(dashboardMessage, `Tarif enregistré pour ${result.rate.city_name}.`);
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  } finally {
    button.disabled = false;
  }
});

fetch("/api/config")
  .then(async (response) => {
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Configuration Supabase indisponible.");
    config = result;
    if (accessToken) showDashboard();
  })
  .catch((error) => setMessage(loginMessage, error.message, true));