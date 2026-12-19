const { databaseRequest, getProductTotal, normalizeCity, requireAdmin, requireConfig, sendJson } = require("../lib/supabase");

const normalizePhone = (phone) => {
  const compact = String(phone).replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  if (/^0[5-7]\d{8}$/.test(compact)) return compact;
  if (/^212[5-7]\d{8}$/.test(compact)) return `0${compact.slice(3)}`;
  if (/^\+212[5-7]\d{8}$/.test(compact)) return `0${compact.slice(4)}`;
  return null;
};
const validStatuses = new Set(["new", "confirmed", "shipped", "delivered", "cancelled"]);
const productColors = new Map([
  ["Corteiz Black Beanie", "Noir"],
  ["Nike Red Beanie", "Rouge"],
  ["LV Black Beanie", "Noir"],
  ["The North Face Black Beanie", "Noir"],
  ["Omerta White Beanie", "Blanc"],
  ["Under Armour White Beanie", "Blanc"],
  ["Under Armour Black Beanie", "Noir"],
  ["Syna Black Beanie", "Noir"],
  ["Syna Black Beanie (V2)", "Noir"],
  ["212 White Beanie", "Blanc"],
  ["Compass Navy Beanie", "Navy"],
  ["ROS Navy Beanie", "Navy"],
  ["Syna White Beanie", "Blanc"],
  ["212 Navy Beanie", "Navy"],
]);
const legacyProducts = new Set(["Black Sport", "White Sport"]);

module.exports = async (req, res) => {
  const config = requireConfig(res);
  if (!config) return;

  if (req.method === "POST") {
    const { clientRequestId, customer, items } = req.body || {};
    const safeCustomer = {
      name: String(customer?.name || "").trim(),
      phone: normalizePhone(customer?.phone),
      city: String(customer?.city || "").trim(),
      address: String(customer?.address || "").trim(),
    };

    if (!/^[\w-]{8,80}$/.test(String(clientRequestId || ""))) return sendJson(res, 400, { error: "Référence de commande invalide." });
    if (safeCustomer.name.length < 2 || safeCustomer.name.length > 100 || !safeCustomer.phone || safeCustomer.city.length < 2 || safeCustomer.city.length > 100 || safeCustomer.address.length < 5 || safeCustomer.address.length > 300) {
      return sendJson(res, 400, { error: "Vérifiez les coordonnées et le numéro mobile marocain." });
    }
    if (!Array.isArray(items) || items.length < 1 || items.length > 20) return sendJson(res, 400, { error: "Panier invalide." });

    const safeItems = [];
    for (const item of items) {
      const product = String(item?.product || "");
      const color = String(item?.color || "");
      const quantity = Number(item?.quantity);
      const expectedColor = productColors.get(product);
      if ((!expectedColor && (!legacyProducts.has(product) || !["Noir", "Blanc"].includes(color))) || (expectedColor && color !== expectedColor) || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return sendJson(res, 400, { error: "Un article du panier est invalide." });
      }
      safeItems.push({ product, color, quantity });
    }

    try {
      const rateRows = await databaseRequest(config, `delivery_rates?select=city_name,fee_dh&active=eq.true&city_key=eq.${encodeURIComponent(normalizeCity(safeCustomer.city))}&limit=1`);
      if (!rateRows.length) return sendJson(res, 400, { error: "Aucun tarif de livraison n'est configuré pour cette ville." });

      const quantity = safeItems.reduce((sum, item) => sum + item.quantity, 0);
      const totalForProducts = getProductTotal(quantity);
      const shipping = rateRows[0].fee_dh;
      const record = {
        client_request_id: clientRequestId,
        customer_name: safeCustomer.name,
        customer_phone: safeCustomer.phone,
        customer_city: rateRows[0].city_name,
        customer_address: safeCustomer.address,
        items: safeItems,
        product_total: totalForProducts,
        delivery_fee: shipping,
        total: totalForProducts + shipping,
        status: "new",
      };

      const created = await databaseRequest(config, "orders?on_conflict=client_request_id", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
        body: JSON.stringify(record),
      });
      const order = created[0] || (await databaseRequest(config, `orders?select=*&client_request_id=eq.${encodeURIComponent(clientRequestId)}&limit=1`))[0];
      if (!order) throw new Error("La commande n'a pas pu être confirmée.");
      return sendJson(res, 201, { order: {
        id: order.id,
        customer: { name: order.customer_name, phone: order.customer_phone, city: order.customer_city, address: order.customer_address },
        items: order.items,
        productTotal: order.product_total,
        deliveryFee: order.delivery_fee,
        total: order.total,
      } });
    } catch (error) {
      console.error("Order persistence failed", error.message);
      return sendJson(res, 500, { error: "Enregistrement impossible pour le moment. Réessayez." });
    }
  }

  if (req.method === "GET") {
    if (!(await requireAdmin(req, res, config))) return;
    const status = String(req.query.status || "");
    if (status && !validStatuses.has(status)) return sendJson(res, 400, { error: "Statut invalide." });
    try {
      const orders = [];
      const pageSize = 500;
      for (let offset = 0; ; offset += pageSize) {
        const query = new URLSearchParams({ select: "*", order: "created_at.desc", limit: String(pageSize) });
        if (status) query.set("status", `eq.${status}`);
        const page = await databaseRequest(config, `orders?${query}`, {
          headers: { Range: `${offset}-${offset + pageSize - 1}` },
        });
        orders.push(...page);
        if (page.length < pageSize) break;
      }
      return sendJson(res, 200, { orders });
    } catch {
      return sendJson(res, 500, { error: "Impossible de charger les commandes." });
    }
  }

  return sendJson(res, 405, { error: "Méthode non autorisée." });
};