// Runs inside the shop's page and returns the product name and price it can find.
// It must not use anything defined outside this function.
function readProduct() {
  const meta = (name) =>
    document.querySelector(`meta[property="${name}"], meta[name="${name}"], meta[itemprop="${name}"]`)?.content;

  let price, currency, name;

  // 1. Many shops describe the product in a hidden JSON block.
  const search = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(search);
    if ([].concat(node["@type"]).includes("Product") && price === undefined) {
      const offer = [].concat(node.offers)[0];
      name = node.name;
      price = offer?.price ?? offer?.lowPrice ?? offer?.priceSpecification?.price;
      currency = offer?.priceCurrency ?? offer?.priceSpecification?.priceCurrency;
    }
    search(node["@graph"]);
    search(node.hasVariant);
  };
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { search(JSON.parse(script.textContent)); } catch { /* ignore broken blocks */ }
  }

  // 2. Otherwise, try the page's meta tags.
  price ??= meta("product:price:amount") ?? meta("og:price:amount") ?? meta("price");
  currency ??= meta("product:price:currency") ?? meta("og:price:currency") ?? meta("priceCurrency");

  const number = parseFloat(String(price ?? "").replace(/,(?=\d{3})/g, ""));
  return {
    name: String(name || meta("og:title") || document.title).trim().slice(0, 200),
    price: Number.isFinite(number) ? number : null,
    currency: /^[A-Z]{3}$/.test(currency) ? currency : "GBP",
  };
}
