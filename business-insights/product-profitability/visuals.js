const DATA_URL = new URL("./case-data.json", import.meta.url);
const COLORS = {
  blue: "#2863a6",
  blueDeep: "#194b82",
  blueWash: "#edf4fb",
  slate: "#8298ad",
  amber: "#c69a55",
  amberWash: "#fbf5e9",
  green: "#397b5c",
  greenWash: "#edf6f0",
  red: "#a95750",
  redWash: "#fbefed",
  grid: "#dfe5eb",
  ink: "#344254",
  muted: "#667180",
};

const number = (value) => Number(value);
const money = (value) => `${value < 0 ? "−" : ""}$${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent = (value, digits = 0) => `${Number(value).toLocaleString("en-US", { maximumFractionDigits: digits })}%`;
const svgText = (x, y, text, anchor = "middle", extra = "") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" ${extra}>${text}</text>`;

function installSvg(el, viewBox, label, content, className = "") {
  el.innerHTML = `<svg class="${className}" viewBox="${viewBox}" role="group" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><title>${label}</title>${content}</svg>`;
}

function renderPareto(el, data) {
  const width = 760;
  const height = 390;
  const left = 76;
  const right = 20;
  const top = 24;
  const bottom = 62;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (value) => left + (value / 100) * plotWidth;
  const y = (value) => top + plotHeight - (value / 100) * plotHeight;
  const grid = [0, 25, 50, 75, 100].map((tick) =>
    `<line x1="${left}" x2="${width - right}" y1="${y(tick)}" y2="${y(tick)}" stroke="${COLORS.grid}" stroke-width="1"/>${svgText(left - 12, y(tick) + 4, `${tick}%`, "end")}${svgText(x(tick), height - bottom + 22, `${tick}%`)}`
  ).join("");
  const line = data.pareto.map(([products, revenue]) => `${x(products)},${y(revenue)}`).join(" ");
  const dots = data.pareto.map(([products, revenue]) => {
    const productCount = Math.round((products / 100) * data.market.products);
    return `<circle cx="${x(products)}" cy="${y(revenue)}" r="4.5" fill="${COLORS.blue}" stroke="#fff" stroke-width="2" tabindex="0" role="img" aria-label="${products}% of products, ${productCount.toLocaleString()} products, ${revenue}% of revenue"><title>${products}% of products (${productCount.toLocaleString()} products): ${revenue}% cumulative revenue</title></circle>`;
  }).join("");
  const content = `
    <rect x="${x(0)}" y="${top}" width="${x(20) - x(0)}" height="${plotHeight}" fill="${COLORS.blueWash}"/>
    <rect x="${x(50)}" y="${top}" width="${x(100) - x(50)}" height="${plotHeight}" fill="${COLORS.amberWash}"/>
    ${grid}
    <line x1="${left}" x2="${left}" y1="${top}" y2="${height - bottom}" stroke="#84909d"/>
    <line x1="${left}" x2="${width - right}" y1="${height - bottom}" y2="${height - bottom}" stroke="#84909d"/>
    <polyline points="${line}" fill="none" stroke="${COLORS.blue}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
    <line x1="${x(20)}" x2="${x(20)}" y1="${y(80)}" y2="${height - bottom}" stroke="${COLORS.blue}" stroke-dasharray="5 5"/>
    <circle cx="${x(20)}" cy="${y(80)}" r="7" fill="${COLORS.blue}"/>
    ${svgText(x(24), y(71), "Top 1,000 products", "start", `fill="${COLORS.ink}" font-weight="600"`)}
    ${svgText(x(24), y(64), "generate 80% of sales", "start")}
    ${svgText(x(75), y(43), "Bottom 2,500", "middle", `fill="${COLORS.ink}" font-weight="600"`)}
    ${svgText(x(75), y(36), "generate 5%", "middle")}
    ${svgText((left + width - right) / 2, height - 12, "Cumulative percentage of products")}
    <text x="18" y="${top + plotHeight / 2}" text-anchor="middle" transform="rotate(-90 18 ${top + plotHeight / 2})">Cumulative sales revenue</text>`;
  installSvg(el, `0 0 ${width} ${height}`, "Illustrative Pareto chart of cumulative product percentage and cumulative sales revenue", content, "case-chart");
}

function makeLongTail(data) {
  const values = [];
  for (const segment of data.distributionSegments) {
    const startRank = Math.round((segment.startPercent / 100) * data.market.products);
    const endRank = Math.round((segment.endPercent / 100) * data.market.products);
    const count = endRank - startRank;
    const average = segment.revenueShare / count;
    for (let i = 0; i < count; i += 1) {
      const position = count === 1 ? 0.5 : i / (count - 1);
      values.push(average * (1.08 - 0.16 * position));
    }
  }
  return values;
}

function renderLongTail(el, data) {
  const values = makeLongTail(data);
  const width = 760;
  const height = 330;
  const left = 76;
  const right = 20;
  const top = 22;
  const bottom = 56;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const max = Math.max(...values);
  const x = (rank) => left + (rank / (values.length - 1)) * plotWidth;
  const y = (value) => top + plotHeight - (value / max) * plotHeight;
  const path = values.map((value, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)},${y(value).toFixed(2)}`).join(" ");
  let cumulative = 0;
  const checkpoints = values.map((value, index) => {
    cumulative += value;
    return { index, value, cumulative };
  }).filter(({ index }) => index === 0 || (index + 1) % 250 === 0 || index === values.length - 1);
  const markers = checkpoints.map(({ index, value, cumulative: revenueShare }) => {
    const rank = index + 1;
    return `<circle cx="${x(index)}" cy="${y(value)}" r="4" fill="${COLORS.blue}" stroke="#fff" stroke-width="1.5" tabindex="0" aria-label="Product rank ${rank}, illustrative individual revenue share ${value.toFixed(3)} percent, cumulative revenue share ${revenueShare.toFixed(1)} percent"><title>Rank ${rank.toLocaleString("en-US")} of ${values.length.toLocaleString("en-US")}: illustrative product revenue share ${value.toFixed(3)}%; cumulative share through this rank ${revenueShare.toFixed(1)}%</title></circle>`;
  }).join("");
  const content = `
    <rect x="${left}" y="${top}" width="${plotWidth * 0.2}" height="${plotHeight}" fill="${COLORS.blueWash}"/>
    <rect x="${left + plotWidth * 0.5}" y="${top}" width="${plotWidth * 0.5}" height="${plotHeight}" fill="${COLORS.amberWash}"/>
    ${[0, 25, 50, 75, 100].map((tick) => {
      const yPos = top + plotHeight - (tick / 100) * plotHeight;
      return `<line x1="${left}" x2="${width - right}" y1="${yPos}" y2="${yPos}" stroke="${COLORS.grid}"/>${svgText(left - 10, yPos + 4, `${tick}%`, "end")}`;
    }).join("")}
    <path d="${path}" fill="none" stroke="${COLORS.blue}" stroke-width="2.4" stroke-linejoin="round"/>
    ${markers}
    <line x1="${left}" x2="${width - right}" y1="${height - bottom}" y2="${height - bottom}" stroke="#84909d"/>
    ${svgText(left, height - bottom + 22, "1")}
    ${svgText(left + plotWidth * 0.2, height - bottom + 22, "1,000")}
    ${svgText(left + plotWidth * 0.5, height - bottom + 22, "2,500")}
    ${svgText(width - right, height - bottom + 22, "5,000")}
    ${svgText((left + width - right) / 2, height - 9, "Product rank (highest to lowest annual revenue)")}
    <text x="18" y="${top + plotHeight / 2}" text-anchor="middle" transform="rotate(-90 18 ${top + plotHeight / 2})">Relative annual revenue</text>
    <g tabindex="0"><title>Generated 5,000-item illustration. Segment totals match the supplied cumulative revenue anchors: top 1,000 products 80%, next 1,500 products 15%, final 2,500 products 5%.</title></g>`;
  installSvg(el, `0 0 ${width} ${height}`, "Generated descending illustrative revenue distribution for 5,000 products", content, "case-chart");
}

function renderComplexity(el, data) {
  const width = 760;
  const height = 310;
  const left = 210;
  const right = 28;
  const barWidth = width - left - right;
  const rows = data.complexity.map((row, index) => {
    const y = 42 + index * 60;
    const parts = [
      ["top", row.top, COLORS.blue],
      ["middle", row.middle, COLORS.slate],
      ["bottom", row.bottom, COLORS.amber],
    ];
    let offset = 0;
    const segments = parts.map(([key, value, color]) => {
      const segmentX = left + (offset / 100) * barWidth;
      offset += value;
      const labelColor = color === COLORS.blue ? "#ffffff" : COLORS.ink;
      return `<rect x="${segmentX}" y="${y}" width="${(value / 100) * barWidth}" height="28" fill="${color}" tabindex="0" role="img" aria-label="${row.measure}, ${key} tier: ${value}%"><title>${row.measure} — ${key} tier: ${value}%</title></rect>${svgText(segmentX + (value / 200) * barWidth, y + 19, `${value}%`, "middle", `style="fill:${labelColor};font-weight:600"`)}`
    }).join("");
    return `${svgText(left - 12, y + 18, row.measure, "end", `fill="${COLORS.ink}"`)}${segments}`;
  }).join("");
  const ticks = [0, 25, 50, 75, 100].map((tick) => {
    const x = left + (tick / 100) * barWidth;
    return `<line x1="${x}" x2="${x}" y1="30" y2="${height - 40}" stroke="${COLORS.grid}"/>${svgText(x, height - 18, `${tick}%`)}`;
  }).join("");
  installSvg(el, `0 0 ${width} ${height}`, "Stacked comparison of product count, revenue, inventory investment, and administration hours across assortment tiers", `${ticks}${rows}`);
}

function renderBasket(el, data) {
  const width = 760;
  const height = 385;
  const basketItems = data.basket.items;
  const labels = basketItems.map((item, index) => {
    const x = 100 + index * 118;
    const y = index === 0 ? 157 : 175 + (index % 2) * 12;
    const words = item.label.split(" ");
    const labelOne = words.length > 2 ? words.slice(0, 2).join(" ") : words[0];
    const labelTwo = words.length > 2 ? words.slice(2).join(" ") : words.slice(1).join(" ");
    const fill = index === 0 ? COLORS.amber : ["#d7e2ec", "#dce7dc", "#d9d4e2", "#d6e1e9"][index - 1];
    return `<g tabindex="0" role="img" aria-label="${item.label}: $${item.value}"><title>${item.label}: $${item.value} of the illustrative average $120 basket</title><rect x="${x}" y="${y}" width="100" height="${index === 0 ? 112 : 88}" rx="8" fill="${fill}" stroke="${index === 0 ? "#956824" : "#bdc9d4"}"/><text x="${x + 50}" y="${y + 34}" text-anchor="middle" style="fill:${COLORS.ink};font-size:13px">${index === 0 ? "$8" : `$${item.value}`}</text><text x="${x + 50}" y="${y + 59}" text-anchor="middle" style="fill:${COLORS.ink};font-size:9.5px">${labelOne}</text><text x="${x + 50}" y="${y + 73}" text-anchor="middle" style="fill:${COLORS.ink};font-size:9.5px">${labelTwo}</text></g>`;
  }).join("");
  const barX = 26;
  const barY = 315;
  const barWidth = width - 52;
  const ingredientWidth = (data.basket.unitPrice / data.basket.averageBasketRevenue) * barWidth;
  const content = `
    <text x="24" y="28" style="fill:${COLORS.ink};font-size:14px;font-weight:600">One illustrative $120 basket</text>
    <path d="M80 92 L120 150 M680 92 L640 150 M80 92 L120 270 Q130 296 155 296 H605 Q630 296 640 270 L680 92" fill="none" stroke="${COLORS.slate}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="126" y1="245" x2="634" y2="245" stroke="${COLORS.grid}" stroke-width="4"/>
    <line x1="122" y1="210" x2="638" y2="210" stroke="${COLORS.grid}" stroke-width="4"/>
    ${labels}
    <rect x="${barX}" y="${barY}" width="${ingredientWidth}" height="25" rx="5" fill="${COLORS.amber}"/>
    <rect x="${barX + ingredientWidth}" y="${barY}" width="${barWidth - ingredientWidth}" height="25" rx="5" fill="${COLORS.blue}"/>
    ${svgText(barX + barWidth / 2, barY + 17, "$112 in other merchandise", "middle", `style="fill:#ffffff;font-weight:600"`)}
    ${svgText(barX + ingredientWidth / 2, barY + 48, "$8 specialty ingredient", "middle")}
    ${svgText(width - 28, barY + 48, "$120 average basket", "end", `style="fill:${COLORS.ink};font-weight:600"`)}`;
  installSvg(el, `0 0 ${width} ${height}`, "Illustration of an eight-dollar ingredient alongside 112 dollars of other merchandise in an illustrative 120-dollar basket", content);
}

function renderBasketRevenue(el, data) {
  const direct = data.basket.directRevenue;
  const other = data.basket.otherRevenue;
  const total = direct + other;
  const ingredientShare = (direct / total) * 100;
  const content = `
    <div class="figure-metrics">
      <div class="figure-metric"><span class="figure-metric__value">${money(direct)}</span><span class="figure-metric__label">Annual direct product revenue</span></div>
      <div class="figure-metric"><span class="figure-metric__value">${money(other)}</span><span class="figure-metric__label">Associated other-product revenue</span></div>
      <div class="figure-metric"><span class="figure-metric__value">${money(total)}</span><span class="figure-metric__label">Total associated basket revenue</span></div>
    </div>
    <div class="bar-track" role="img" aria-label="${ingredientShare.toFixed(2)} percent specialty ingredient and ${(100 - ingredientShare).toFixed(2)} percent other merchandise">
      <div class="bar-segment segment--tail" style="width:${ingredientShare}%" title="Specialty ingredient: ${money(direct)} (${ingredientShare.toFixed(2)}%)"><span>${ingredientShare.toFixed(2)}%</span></div>
      <div class="bar-segment segment--top" style="width:${100 - ingredientShare}%" title="Other merchandise: ${money(other)} (${(100 - ingredientShare).toFixed(2)}%)"><span>${(100 - ingredientShare).toFixed(2)}% other merchandise</span></div>
    </div>
    <p class="figure-caption">Associated revenue is descriptive co-occurrence, not incremental or causal sales.</p>`;
  el.innerHTML = content;
}

function renderNetwork(el, data) {
  const width = 760;
  const height = 515;
  const nodeMap = Object.fromEntries(data.network.nodes.map((node) => [node.id, node]));
  const edges = data.network.links.map((link) => {
    const source = nodeMap[link.source];
    const target = nodeMap[link.target];
    return `<line x1="${source.x}" y1="${source.y}" x2="${target.x}" y2="${target.y}" stroke="${link.source === "vanilla" || link.target === "vanilla" ? "#90a4b4" : "#b6c2cc"}" stroke-width="${1 + link.strength * 4}" stroke-linecap="round" tabindex="0" role="img" aria-label="${link.note}: ${source.label} and ${target.label}; illustrative strength ${link.strength.toFixed(2)}"><title>${link.note}: ${source.label} and ${target.label}; illustrative strength ${link.strength.toFixed(2)}</title></line>`;
  }).join("");
  const nodes = data.network.nodes.map((node) => {
    const radius = node.central ? 16 : Math.max(12, Math.min(34, 6 + Math.sqrt(node.revenue) / 4));
    const fill = node.central ? COLORS.amber : COLORS.blue;
    const labelY = node.y + radius + 21;
    return `<g tabindex="0" role="img" aria-label="${node.label}, illustrative annual revenue $${node.revenue.toLocaleString("en-US")}"><title>${node.label}: illustrative annual revenue $${node.revenue.toLocaleString("en-US")}${node.central ? ". Low direct sales in this conceptual example." : ". Node size represents relative illustrative revenue."}</title><circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${fill}" stroke="#fff" stroke-width="2"/><text x="${node.x}" y="${labelY}" text-anchor="middle" fill="${COLORS.ink}" font-size="13">${node.label}</text></g>`;
  }).join("");
  installSvg(el, `0 0 ${width} ${height}`, "Conceptual product relationship network; node size and connection thickness represent illustrative values", `${edges}${nodes}`);
}

function renderDecisionMatrix(el, explanation) {
  const quadrants = [
    { title: "Strategic Support", description: "Low direct contribution; high basket relevance. Potential action: protect or optimize, while testing whether the relationship is meaningful.", key: "strategic" },
    { title: "Core Products", description: "High direct contribution; high basket relevance. Potential action: prioritize availability and assess how the product supports the wider assortment.", key: "core" },
    { title: "Review Candidates", description: "Low direct contribution; low basket relevance. Potential action: consider rationalization only after checking cost, substitution, seasonality, and customer needs.", key: "review" },
    { title: "Standalone Value", description: "High direct contribution; low basket relevance. Potential action: maintain profitability and availability based on its direct value.", key: "standalone" },
  ];
  el.innerHTML = `
    <p class="matrix-axis-label">Basket relevance: lower at the bottom, higher at the top</p>
    <div class="decision-matrix" role="group" aria-label="Decision matrix: direct product contribution by basket relevance">
      ${quadrants.map((item, index) => `<button class="matrix-quadrant" type="button" data-quadrant="${item.key}" aria-pressed="false"><h4>${item.title}</h4><p>${item.description.split(". Potential")[0]}.</p><span class="matrix-marker">${["Vanilla bean paste · conditional", "Core baking supplies · illustrative", "Low-activity item · illustrative", "Profitable specialty tool · illustrative"][index]}</span></button>`).join("")}
    </div>
    <p class="matrix-axis-label">Direct product contribution: low on the left; high on the right →</p>`;
  const text = explanation || document.querySelector("[data-matrix-explanation]");
  el.querySelectorAll("[data-quadrant]").forEach((button) => {
    button.addEventListener("click", () => {
      el.querySelectorAll("[data-quadrant]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      if (text) text.textContent = quadrants.find((item) => item.key === button.dataset.quadrant).description;
    });
  });
}

function renderScenarios(el) {
  const width = 760;
  const height = 230;
  const cards = [
    { name: "A · The customer stays", amount: "$8 lost", color: COLORS.green, text: "Remaining items purchased" },
    { name: "B · The basket shrinks", amount: "$50 lost", color: COLORS.amber, text: "Some related items skipped" },
    { name: "C · The customer goes elsewhere", amount: "$120 lost", color: COLORS.red, text: "Full basket may move" },
  ];
  const content = cards.map((card, index) => {
    const x = 12 + index * 250;
    return `<g tabindex="0" role="img" aria-label="${card.name}: ${card.amount}, illustrative only"><title>${card.name}: ${card.amount}. ${card.text}. Scenario only, not a probability estimate.</title><rect x="${x}" y="12" width="236" height="196" rx="10" fill="#fff" stroke="${COLORS.grid}"/><circle cx="${x + 118}" cy="73" r="35" fill="${index === 0 ? COLORS.greenWash : index === 1 ? COLORS.amberWash : COLORS.redWash}" stroke="${card.color}" stroke-width="2"/><path d="M${x + 99} 68 h38 l-5 22 h-28 z M${x + 105} 68 l6-12 M${x + 132} 68 l-6-12" fill="none" stroke="${card.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="${x + 118}" y="132" text-anchor="middle" style="fill:${COLORS.ink};font-size:13px;font-weight:600">${card.name}</text><text x="${x + 118}" y="157" text-anchor="middle" style="fill:${COLORS.muted};font-size:11px">${card.text}</text><text x="${x + 118}" y="188" text-anchor="middle" style="fill:${card.color};font-size:17px;font-weight:700">${card.amount}</text></g>`;
  }).join("");
  installSvg(el, `0 0 ${width} ${height}`, "Three possible customer responses to a product removal, with illustrative revenue loss scenarios of 8, 50, or 120 dollars", content);
}

function renderDecisionFlow(el) {
  const width = 760;
  const height = 450;
  const steps = [
    "Identify a\nslow-moving\nproduct",
    "Assess direct\ncontribution",
    "Review inventory\nand avoidable\ncomplexity",
    "Examine basket\npatterns and\ncustomer needs",
    "Assess substitution\nand financial\nsensitivity",
    "Test a change\nwhere practical",
  ];
  const stepWidth = 105;
  const gap = 19;
  const startX = 10;
  const boxes = steps.map((label, index) => {
    const x = startX + index * (stepWidth + gap);
    const lines = label.split("\n").map((line, lineIndex) =>
      `<text x="${x + stepWidth / 2}" y="${66 + lineIndex * 16}" text-anchor="middle" style="fill:${COLORS.ink}">${line}</text>`
    ).join("");
    const connector = index < steps.length - 1
      ? `<path d="M${x + stepWidth} 73 h${gap - 4} l-5-4 m5 4 l-5 4" fill="none" stroke="${COLORS.slate}" stroke-width="2"/>`
      : "";
    return `<g tabindex="0" role="img" aria-label="${label.replaceAll("\n", " ")}"><title>${label.replaceAll("\n", " ")}</title><rect x="${x}" y="28" width="${stepWidth}" height="90" rx="8" fill="${index === 3 ? COLORS.amberWash : "#fff"}" stroke="${index === 3 ? COLORS.amber : COLORS.grid}" stroke-width="1.5"/>${lines}</g>${connector}`;
  }).join("");
  const actions = [
    "Retain",
    "Reduce inventory",
    "Change replenishment",
    "Consolidate similar items",
    "Offer special order",
    "Run a controlled test",
    "Discontinue",
  ];
  const actionNodes = actions.map((action, index) => {
    const row = index < 4 ? 0 : 1;
    const col = row === 0 ? index : index - 4;
    const cellWidth = row === 0 ? 174 : 232;
    const x = row === 0 ? 14 + col * 183 : 60 + col * 244;
    const y = row === 0 ? 324 : 376;
    return `<g tabindex="0" role="img" aria-label="Possible managerial action: ${action}"><title>Possible action requiring managerial review: ${action}</title><rect x="${x}" y="${y}" width="${cellWidth}" height="36" rx="18" fill="#fff" stroke="${COLORS.blue}" stroke-width="1.4"/><text x="${x + cellWidth / 2}" y="${y + 23}" text-anchor="middle" style="fill:${COLORS.blueDeep}" font-size="12">${action}</text></g>`;
  }).join("");
  const content = `${boxes}
    <path d="M382 120 v32" fill="none" stroke="${COLORS.slate}" stroke-width="2"/>
    <path d="M376 147 l6 8 6-8" fill="none" stroke="${COLORS.slate}" stroke-width="2"/>
    <rect x="185" y="157" width="390" height="72" rx="9" fill="${COLORS.blueWash}" stroke="#c9d9e9" stroke-width="1.5"/>
    <text x="380" y="184" text-anchor="middle" style="fill:${COLORS.blueDeep}" font-size="14" font-weight="600">Managerial judgment</text>
    <text x="380" y="206" text-anchor="middle">Combine evidence, customer context, operations, and uncertainty.</text>
    <path d="M380 229 v27 M380 256 H96 M380 256 H660 M96 256 v42 M279 256 v42 M462 256 v42 M645 256 v42" fill="none" stroke="${COLORS.slate}" stroke-width="1.5"/>
    <path d="M90 291 l6 8 6-8 M273 291 l6 8 6-8 M456 291 l6 8 6-8 M639 291 l6 8 6-8" fill="none" stroke="${COLORS.slate}" stroke-width="1.5"/>
    <text x="380" y="283" text-anchor="middle" style="fill:${COLORS.muted}" font-size="11">Possible next steps, not automatic recommendations</text>
    ${actionNodes}`;
  installSvg(el, `0 0 ${width} ${height}`, "Decision flow from identifying a slow-moving item through financial and customer analysis to seven possible managerial actions", content);
}

function readFinancialValues() {
  return {
    directRevenue: number(document.querySelector("#direct-revenue").value),
    otherRevenue: number(document.querySelector("#other-revenue").value),
    directMargin: number(document.querySelector("#direct-margin").value),
    otherMargin: number(document.querySelector("#other-margin").value),
    avoidableSavings: number(document.querySelector("#avoidable-savings").value),
    associatedSalesLost: number(document.querySelector("#sales-loss").value),
  };
}

function financialError(values) {
  const emptyInput = [
    ["#direct-revenue", "Annual direct product revenue"],
    ["#other-revenue", "Associated annual other-product revenue"],
    ["#direct-margin", "Direct product contribution margin"],
    ["#other-margin", "Other-product contribution margin"],
    ["#avoidable-savings", "Annual avoidable cost savings"],
    ["#sales-loss", "Estimated associated sales lost"],
  ].find(([selector]) => document.querySelector(selector).value.trim() === "");
  if (emptyInput) return `${emptyInput[1]} is required.`;
  const fields = [
    ["Annual direct product revenue", values.directRevenue, 0, Infinity],
    ["Associated annual other-product revenue", values.otherRevenue, 0, Infinity],
    ["Direct product contribution margin", values.directMargin, 0, 100],
    ["Other-product contribution margin", values.otherMargin, 0, 100],
    ["Annual avoidable cost savings", values.avoidableSavings, 0, Infinity],
    ["Associated sales lost", values.associatedSalesLost, 0, 100],
  ];
  const invalid = fields.find(([, value, min, max]) => !Number.isFinite(value) || value < min || value > max);
  return invalid ? `${invalid[0]} must be a valid number between ${invalid[2]} and ${Number.isFinite(invalid[3]) ? invalid[3] : "no upper limit"}.` : "";
}

function renderWaterfall(el, values, result) {
  const width = 760;
  const height = 300;
  const left = 56;
  const right = 20;
  const top = 24;
  const bottom = 58;
  const plotHeight = height - top - bottom;
  const direct = values.directRevenue * values.directMargin / 100;
  const other = values.otherRevenue * values.otherMargin / 100 * values.associatedSalesLost / 100;
  const steps = [
    { label: "Avoidable\nsavings", amount: values.avoidableSavings, start: 0, end: values.avoidableSavings, color: COLORS.green },
    { label: "Lost direct\ncontribution", amount: -direct, start: values.avoidableSavings, end: values.avoidableSavings - direct, color: COLORS.red },
    { label: "Lost associated\ncontribution", amount: -other, start: values.avoidableSavings - direct, end: result, color: COLORS.red },
    { label: "Net annual\nimpact", amount: result, start: 0, end: result, color: result >= 0 ? COLORS.green : COLORS.red, total: true },
  ];
  const valuesToScale = [0, ...steps.map((step) => step.start), ...steps.map((step) => step.end)];
  let min = Math.min(...valuesToScale);
  let max = Math.max(...valuesToScale);
  const padding = Math.max(25, (max - min) * 0.13);
  min -= padding;
  max += padding;
  if (min === max) { min -= 1; max += 1; }
  const y = (value) => top + ((max - value) / (max - min)) * plotHeight;
  const zero = y(0);
  const barWidth = 112;
  const gap = 38;
  const barStart = left + 18;
  const bars = steps.map((step, index) => {
    const x = barStart + index * (barWidth + gap);
    const topY = Math.min(y(step.start), y(step.end));
    const barHeight = Math.max(2, Math.abs(y(step.start) - y(step.end)));
    const labelLines = step.label.split("\n").map((line, lineIndex) => svgText(x + barWidth / 2, height - bottom + 18 + lineIndex * 14, line));
    return `<rect x="${x}" y="${topY}" width="${barWidth}" height="${barHeight}" rx="3" fill="${step.color}" tabindex="0" role="img" aria-label="${step.label.replace("\n", " ")}: ${money(step.amount)}"><title>${step.label.replace("\n", " ")}: ${money(step.amount)}</title></rect>${svgText(x + barWidth / 2, topY - 8, money(step.amount), "middle", `style="fill:${step.color};font-weight:600"`)}${labelLines}`;
  }).join("");
  const content = `
    <line x1="${left}" x2="${width - right}" y1="${zero}" y2="${zero}" stroke="#8b96a2" stroke-dasharray="5 4"/>
    <text x="${left - 8}" y="${zero - 6}" text-anchor="end" fill="${COLORS.muted}" font-size="11">$0</text>
    ${bars}
    ${svgText(width / 2, 17, "Financial impact, dollars", "middle", `fill="${COLORS.ink}" font-weight="600"`)}`;
  installSvg(el, `0 0 ${width} ${height}`, "Dynamic waterfall chart of cost savings, lost contributions, and net annual profit impact", content);
}

function renderSensitivity(el, values, result, breakEven) {
  const width = 760;
  const height = 340;
  const left = 78;
  const right = 24;
  const top = 26;
  const bottom = 62;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const direct = values.directRevenue * values.directMargin / 100;
  const associatedContribution = values.otherRevenue * values.otherMargin / 100;
  const y0Value = values.avoidableSavings - direct;
  const endValue = y0Value - associatedContribution;
  let min = Math.min(0, y0Value, endValue);
  let max = Math.max(0, y0Value, endValue);
  const padding = Math.max(20, (max - min) * 0.12);
  min -= padding;
  max += padding;
  const x = (loss) => left + (loss / 100) * plotWidth;
  const y = (impact) => top + ((max - impact) / (max - min)) * plotHeight;
  const zeroY = y(0);
  const breakValid = Number.isFinite(breakEven) && breakEven >= 0 && breakEven <= 1 && associatedContribution > 0;
  const favorableShare = associatedContribution === 0
    ? (y0Value >= 0 ? 1 : 0)
    : y0Value < 0
      ? 0
      : endValue >= 0
        ? 1
        : Math.max(0, Math.min(1, breakEven));
  const favorableWidth = plotWidth * favorableShare;
  const favorableX = x(favorableShare * 100);
  const favorableRegion = favorableWidth > 0
    ? `<rect x="${left}" y="${top}" width="${favorableWidth}" height="${plotHeight}" fill="${COLORS.greenWash}"/>`
    : "";
  const unfavorableRegion = favorableShare < 1
    ? `<rect x="${left + favorableWidth}" y="${top}" width="${plotWidth - favorableWidth}" height="${plotHeight}" fill="${COLORS.redWash}"/>`
    : "";
  const line = `M${x(0)},${y(y0Value)} L${x(100)},${y(endValue)}`;
  const currentLoss = values.associatedSalesLost;
  const currentImpact = values.avoidableSavings - direct - associatedContribution * currentLoss / 100;
  const grid = [-100, -50, 0, 50, 100].map((tick) => {
    const xPos = x(tick);
    return `<line x1="${xPos}" x2="${xPos}" y1="${top}" y2="${height - bottom}" stroke="${COLORS.grid}"/>${svgText(xPos, height - bottom + 22, `${tick}%`)}`;
  }).join("");
  const tickValues = Array.from({ length: 5 }, (_, index) => min + ((max - min) * index) / 4);
  const yGrid = tickValues.map((value) => `<line x1="${left}" x2="${width - right}" y1="${y(value)}" y2="${y(value)}" stroke="${COLORS.grid}"/>${svgText(left - 10, y(value) + 4, money(value), "end")}`).join("");
  const marker = breakValid
    ? `<line x1="${favorableX}" x2="${favorableX}" y1="${zeroY}" y2="${height - bottom}" stroke="${COLORS.amber}" stroke-dasharray="5 4"/><circle cx="${favorableX}" cy="${zeroY}" r="6" fill="${COLORS.amber}"><title>Break-even at ${percent(breakEven * 100, 2)} associated sales lost</title></circle>`
    : "";
  const content = `
    ${favorableRegion}${unfavorableRegion}${grid}${yGrid}
    <line x1="${left}" x2="${width - right}" y1="${zeroY}" y2="${zeroY}" stroke="#6d7884" stroke-dasharray="6 4"/>
    <path d="${line}" fill="none" stroke="${COLORS.blue}" stroke-width="4" stroke-linecap="round"/>
    ${marker}
    <line x1="${x(currentLoss)}" x2="${x(currentLoss)}" y1="${y(currentImpact)}" y2="${height - bottom}" stroke="${COLORS.blueDeep}" stroke-dasharray="4 4"/>
    <circle cx="${x(currentLoss)}" cy="${y(currentImpact)}" r="7" fill="${currentImpact >= 0 ? COLORS.green : COLORS.red}" stroke="#fff" stroke-width="2"><title>Current assumption: ${percent(currentLoss)} associated sales lost; estimated annual profit impact ${money(currentImpact)}</title></circle>
    ${svgText(left + 10, top + 18, "Potentially favorable", "start", `style="fill:${COLORS.green};font-weight:600"`)}
    ${svgText(width - right - 10, height - bottom - 10, "Potentially unfavorable", "end", `style="fill:${COLORS.red};font-weight:600"`)}
    ${svgText(width / 2, height - 10, "Associated other-product sales lost")}
    <text x="18" y="${top + plotHeight / 2}" text-anchor="middle" transform="rotate(-90 18 ${top + plotHeight / 2})">Estimated annual profit impact</text>`;
  installSvg(el, `0 0 ${width} ${height}`, "Sensitivity line showing modeled profit impact as associated other-product sales lost rises from zero to one hundred percent", content);
}

function updateFinancial(data) {
  const values = readFinancialValues();
  const error = financialError(values);
  const errorEl = document.querySelector("[data-financial-error]");
  if (errorEl) {
    errorEl.hidden = !error;
    errorEl.textContent = error;
  }
  if (error) return;
  const directContribution = values.directRevenue * values.directMargin / 100;
  const associatedContribution = values.otherRevenue * values.otherMargin / 100;
  const lostAssociated = associatedContribution * values.associatedSalesLost / 100;
  const result = values.avoidableSavings - directContribution - lostAssociated;
  const impact = document.querySelector("[data-profit-impact]");
  impact.textContent = money(result);
  impact.classList.toggle("is-positive", result >= 0);
  impact.classList.toggle("is-negative", result < 0);
  impact.dataset.result = result >= 0 ? "positive" : "negative";
  document.querySelector("[data-savings-value]").textContent = money(values.avoidableSavings);
  document.querySelector("[data-direct-loss]").textContent = `−${money(directContribution)}`;
  document.querySelector("[data-associated-loss]").textContent = `−${money(lostAssociated)}`;
  document.querySelector("#sales-loss-output").textContent = percent(values.associatedSalesLost);
  document.querySelector("[data-profit-interpretation]").textContent = result >= 0
    ? "Discontinuation is financially favorable under these assumptions."
    : "Discontinuation is financially unfavorable under these assumptions.";
  const breakEvenEl = document.querySelector("[data-break-even]");
  if (associatedContribution === 0) {
    breakEvenEl.textContent = values.avoidableSavings >= directContribution
      ? "No associated contribution is modeled. Under these inputs, the decision depends on direct contribution and avoidable savings."
      : "No associated contribution is modeled. Direct contribution exceeds avoidable savings, so discontinuation is unfavorable even if no associated sales are lost.";
  } else {
    const threshold = (values.avoidableSavings - directContribution) / associatedContribution;
    if (threshold < 0) {
      breakEvenEl.textContent = "Discontinuation is financially unfavorable even with 0% associated sales lost.";
    } else if (threshold > 1) {
      breakEvenEl.textContent = "The modeled savings exceed contribution losses even if 100% of associated other-product sales are lost.";
    } else {
      breakEvenEl.textContent = `Under these assumptions, discontinuation becomes financially unfavorable if more than approximately ${percent(threshold * 100, 2)} of associated other-product sales are lost.`;
    }
  }
  renderWaterfall(document.querySelector('[data-visual="waterfall"]'), values, result);
  const threshold = associatedContribution === 0 ? NaN : (values.avoidableSavings - directContribution) / associatedContribution;
  renderSensitivity(document.querySelector('[data-visual="sensitivity"]'), values, result, threshold);
}

function mountFinancial(data) {
  const defaults = data.financialDefaults;
  document.querySelector("#direct-revenue").value = defaults.directRevenue;
  document.querySelector("#other-revenue").value = defaults.otherRevenue;
  document.querySelector("#direct-margin").value = defaults.directMargin;
  document.querySelector("#other-margin").value = defaults.otherMargin;
  document.querySelector("#avoidable-savings").value = defaults.avoidableSavings;
  document.querySelector("#sales-loss").value = defaults.associatedSalesLost;
  const controls = document.querySelectorAll("#direct-revenue, #other-revenue, #direct-margin, #other-margin, #avoidable-savings, #sales-loss");
  controls.forEach((control) => control.addEventListener("input", () => updateFinancial(data)));
  document.querySelector("[data-reset-financial]").addEventListener("click", () => {
    const defaults = data.financialDefaults;
    document.querySelector("#direct-revenue").value = defaults.directRevenue;
    document.querySelector("#other-revenue").value = defaults.otherRevenue;
    document.querySelector("#direct-margin").value = defaults.directMargin;
    document.querySelector("#other-margin").value = defaults.otherMargin;
    document.querySelector("#avoidable-savings").value = defaults.avoidableSavings;
    document.querySelector("#sales-loss").value = defaults.associatedSalesLost;
    updateFinancial(data);
  });
  updateFinancial(data);
}

function renderAssociation(el, defaults) {
  defaults = defaults.association;
  el.innerHTML = `
    <div class="association-explorer calculator">
      <div class="calculator-inputs">
        <div class="field"><label for="association-n">Total transactions</label><input id="association-n" type="number" min="0" step="1" value="${defaults.transactions}"></div>
        <div class="field"><label for="association-a">Transactions with Product A</label><input id="association-a" type="number" min="0" step="1" value="${defaults.productA}"></div>
        <div class="field"><label for="association-b">Transactions with Product B</label><input id="association-b" type="number" min="0" step="1" value="${defaults.productB}"></div>
        <div class="field"><label for="association-both">Transactions with both</label><input id="association-both" type="number" min="0" step="1" value="${defaults.both}"></div>
      </div>
      <p class="input-error" data-association-error role="alert" hidden></p>
      <div class="metric-grid" aria-live="polite">
        <div class="metric"><span class="metric-value" data-stat="supportA">1%</span><span class="metric-label">Support of A</span></div>
        <div class="metric"><span class="metric-value" data-stat="supportB">5%</span><span class="metric-label">Support of B</span></div>
        <div class="metric"><span class="metric-value" data-stat="joint">0.4%</span><span class="metric-label">Joint support</span></div>
        <div class="metric"><span class="metric-value" data-stat="confAB">40%</span><span class="metric-label">Confidence A → B</span></div>
        <div class="metric"><span class="metric-value" data-stat="confBA">8%</span><span class="metric-label">Confidence B → A</span></div>
        <div class="metric"><span class="metric-value" data-stat="lift">8</span><span class="metric-label">Lift</span></div>
        <div class="metric"><span class="metric-value" data-stat="phi">0.161</span><span class="metric-label">Binary correlation (phi)</span></div>
      </div>
      <p class="field-help">Confidence is directional; lift and phi are symmetric. A strong lift based on few observations may be unreliable. None of these measures establishes causal impact.</p>
    </div>`;
  const fields = ["#association-n", "#association-a", "#association-b", "#association-both"].map((selector) => el.querySelector(selector));
  const outputs = Object.fromEntries(["supportA", "supportB", "joint", "confAB", "confBA", "lift", "phi"].map((name) => [name, el.querySelector(`[data-stat="${name}"]`)]));
  const error = el.querySelector("[data-association-error]");
  function update() {
    const [n, a, b, both] = fields.map((field) => Number(field.value));
    let message = "";
    if (![n, a, b, both].every((value) => Number.isInteger(value) && value >= 0)) {
      message = "Enter nonnegative whole-number transaction counts.";
    } else if (a > n || b > n || both > n) {
      message = "Product counts and joint counts cannot exceed total transactions.";
    } else if (both > Math.min(a, b)) {
      message = "Transactions containing both products cannot exceed either individual product count.";
    } else if (both < Math.max(0, a + b - n)) {
      message = "Joint purchases must be at least the minimum overlap implied by the individual counts.";
    }
    error.hidden = !message;
    error.textContent = message;
    if (message) return;
    const share = (value) => n > 0 ? `${(100 * value / n).toLocaleString("en-US", { maximumFractionDigits: 2 })}%` : "Not defined";
    const conditional = (numerator, denominator) => denominator > 0 ? `${(100 * numerator / denominator).toLocaleString("en-US", { maximumFractionDigits: 2 })}%` : "Not defined";
    const liftValue = a > 0 && b > 0 ? (both * n) / (a * b) : NaN;
    const denominator = Math.sqrt(a * b * (n - a) * (n - b));
    const phiValue = denominator > 0 ? ((n * both) - (a * b)) / denominator : NaN;
    outputs.supportA.textContent = share(a);
    outputs.supportB.textContent = share(b);
    outputs.joint.textContent = share(both);
    outputs.confAB.textContent = conditional(both, a);
    outputs.confBA.textContent = conditional(both, b);
    outputs.lift.textContent = Number.isFinite(liftValue) ? liftValue.toLocaleString("en-US", { maximumFractionDigits: 3 }) : "Not defined";
    outputs.phi.textContent = Number.isFinite(phiValue) ? phiValue.toLocaleString("en-US", { maximumFractionDigits: 3 }) : "Not defined";
  }
  fields.forEach((field) => field.addEventListener("input", update));
}

let matrixRows;
const productLabels = ["A", "B", "C", "D", "E"];

function cooccurrence(rows) {
  const result = productLabels.map(() => productLabels.map(() => 0));
  rows.forEach((row) => {
    row.forEach((value, i) => {
      for (let j = 0; j < productLabels.length; j += 1) result[i][j] += value * row[j];
    });
  });
  return result;
}

function renderTransactionMatrix(el, rows) {
  const header = `<thead><tr><th scope="col">Transaction</th>${productLabels.map((label) => `<th scope="col">Product ${label}</th>`).join("")}</tr></thead>`;
  const body = rows.map((row, rowIndex) => `<tr><th scope="row">T${rowIndex + 1}</th>${row.map((value, columnIndex) => `<td><button class="matrix-cell" type="button" aria-pressed="${value === 1}" aria-label="Toggle Product ${productLabels[columnIndex]} in transaction ${rowIndex + 1}; currently ${value === 1 ? "present" : "absent"}" data-row="${rowIndex}" data-column="${columnIndex}">${value}</button></td>`).join("")}</tr>`).join("");
  el.innerHTML = `<div class="table-scroll"><table class="editable-matrix">${header}<tbody>${body}</tbody></table></div>`;
  el.querySelectorAll("[data-row][data-column]").forEach((button) => button.addEventListener("click", () => {
    const row = Number(button.dataset.row);
    const column = Number(button.dataset.column);
    rows[row][column] = rows[row][column] ? 0 : 1;
    button.textContent = String(rows[row][column]);
    button.setAttribute("aria-pressed", String(rows[row][column] === 1));
    button.setAttribute("aria-label", `Toggle Product ${productLabels[column]} in transaction ${row + 1}; currently ${rows[row][column] === 1 ? "present" : "absent"}`);
    renderHeatmap(document.querySelector('[data-visual="cooccurrence-heatmap"]'), cooccurrence(rows));
  }));
}

function renderHeatmap(el, values) {
  const max = Math.max(1, ...values.flat());
  const header = `<thead><tr><th scope="col">Product</th>${productLabels.map((label) => `<th scope="col">${label}</th>`).join("")}</tr></thead>`;
  const body = values.map((row, i) => `<tr><th scope="row">${productLabels[i]}</th>${row.map((value, j) => {
    const level = Math.ceil((value / max) * 3);
    const interpretation = i === j ? `${value} transactions contain Product ${productLabels[i]}` : `${value} transactions contain both Product ${productLabels[i]} and Product ${productLabels[j]}`;
    return `<td data-level="${level}" data-diagonal="${i === j}" tabindex="0" title="${interpretation}" aria-label="${interpretation}">${value}</td>`;
  }).join("")}</tr>`).join("");
  el.innerHTML = `<div class="table-scroll" aria-live="polite"><table class="heatmap"><caption>Co-occurrence counts from the editable example matrix</caption>${header}<tbody>${body}</tbody></table></div><p class="field-help">Diagonal cells show individual product counts; off-diagonal cells show joint transaction counts.</p>`;
}

function renderDashboard(el, rows) {
  const actionValues = [...new Set(rows.map((row) => row.action))];
  el.innerHTML = `
    <div class="dashboard-filters">
      <div class="field"><label for="dashboard-action">Filter by potential action</label><select id="dashboard-action"><option value="">All illustrative actions</option>${actionValues.map((action) => `<option>${action}</option>`).join("")}</select></div>
      <p class="field-help">Synthetic example values only; actions are screening prompts for managerial review.</p>
    </div>
    <div class="dashboard-table-wrap"><table class="dashboard-table">
      <thead><tr>${[
        ["product", "Product", "text"], ["annualRevenue", "Annual revenue", "number"], ["directContribution", "Direct contribution", "number"], ["baskets", "Associated baskets", "number"], ["associatedOtherRevenue", "Associated other-product revenue", "number"], ["multiplier", "Associated Revenue Multiplier", "number"], ["associatedContribution", "Associated other-product contribution at 40% margin", "number"], ["avoidableCosts", "Avoidable costs", "number"], ["action", "Potential action (review required)", "text"],
      ].map(([key, label]) => `<th scope="col" data-sort="${key}" aria-sort="none"><button type="button">${label}</button></th>`).join("")}</tr></thead>
    <tbody data-dashboard-rows aria-live="polite"></tbody>
    </table></div>
    <p class="field-help">The contribution column is associated other-product contribution, not incremental contribution. Revenue multiplier is descriptive and is not a standalone ranking criterion.</p>
    <div class="chart-frame"><div data-dashboard-scatter></div></div>`;
  let sortKey = "annualRevenue";
  let direction = -1;
  const tbody = el.querySelector("[data-dashboard-rows]");
  const filter = el.querySelector("#dashboard-action");
  function renderRows() {
    const visible = rows.filter((row) => !filter.value || row.action === filter.value);
    visible.sort((a, b) => {
      const aValue = sortKey === "multiplier" ? a.associatedOtherRevenue / a.annualRevenue : sortKey === "associatedContribution" ? a.associatedOtherRevenue * 0.4 : a[sortKey];
      const bValue = sortKey === "multiplier" ? b.associatedOtherRevenue / b.annualRevenue : sortKey === "associatedContribution" ? b.associatedOtherRevenue * 0.4 : b[sortKey];
      return typeof aValue === "string" ? direction * aValue.localeCompare(bValue) : direction * (aValue - bValue);
    });
    tbody.innerHTML = visible.map((row) => {
      const associatedContribution = row.associatedOtherRevenue * 0.4;
      const multiplier = row.annualRevenue > 0 ? row.associatedOtherRevenue / row.annualRevenue : NaN;
      return `<tr><th scope="row">${row.product}</th><td class="numeric">${money(row.annualRevenue)}</td><td class="numeric">${money(row.directContribution)}</td><td class="numeric">${row.baskets.toLocaleString("en-US")}</td><td class="numeric">${money(row.associatedOtherRevenue)}</td><td class="numeric">${Number.isFinite(multiplier) ? `${multiplier.toFixed(2)}×` : "Not defined"}</td><td class="numeric">${money(associatedContribution)}</td><td class="numeric">${money(row.avoidableCosts)}</td><td><span class="status-chip status-chip--review">${row.action}</span></td></tr>`;
    }).join("");
    el.querySelectorAll("th[data-sort]").forEach((heading) => heading.setAttribute("aria-sort", heading.dataset.sort === sortKey ? (direction === 1 ? "ascending" : "descending") : "none"));
    renderDashboardScatter(el.querySelector("[data-dashboard-scatter]"), visible);
  }
  el.querySelectorAll("th[data-sort] button").forEach((button) => button.addEventListener("click", () => {
    const next = button.closest("th").dataset.sort;
    if (sortKey === next) direction *= -1;
    else { sortKey = next; direction = 1; }
    renderRows();
  }));
  filter.addEventListener("change", renderRows);
  renderRows();
}

function renderDashboardScatter(el, rows) {
  const width = 760;
  const height = 300;
  const left = 74;
  const top = 24;
  const right = 22;
  const bottom = 48;
  const maxX = Math.max(1, ...rows.map((row) => row.directContribution));
  const maxY = Math.max(1, ...rows.map((row) => row.associatedOtherRevenue * 0.4));
  const x = (value) => left + (value / maxX) * (width - left - right);
  const y = (value) => top + (1 - value / maxY) * (height - top - bottom);
  const points = rows.map((row) => `<circle cx="${x(row.directContribution)}" cy="${y(row.associatedOtherRevenue * 0.4)}" r="7" fill="${row.product === "Specialty vanilla bean paste" ? COLORS.amber : COLORS.blue}" tabindex="0" aria-label="${row.product}: direct contribution ${money(row.directContribution)}; associated other-product contribution ${money(row.associatedOtherRevenue * 0.4)} at modeled 40% margin, not incremental contribution"><title>${row.product}: direct contribution ${money(row.directContribution)}; associated other-product contribution ${money(row.associatedOtherRevenue * 0.4)} at modeled 40% margin, not incremental contribution</title></circle>`).join("");
  const grid = [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
    const xv = maxX * fraction;
    const yv = maxY * fraction;
    return `<line x1="${left}" x2="${width - right}" y1="${y(yv)}" y2="${y(yv)}" stroke="${COLORS.grid}"/>${svgText(left - 8, y(yv) + 4, money(yv), "end")}${svgText(x(xv), height - 16, money(xv))}`;
  }).join("");
  const content = `${grid}${points}${svgText((left + width - right) / 2, height - 1, "Direct product contribution")}${svgText(left, top + 14, "Associated contribution (modeled at 40%; not incremental)", "start", `fill="${COLORS.ink}" font-size="11"`)}<g tabindex="0"><title>Each point is synthetic. The vertical measure is associated other-product contribution, not incremental contribution.</title></g>`;
  installSvg(el, `0 0 ${width} ${height}`, "Illustrative scatterplot comparing direct product contribution with associated other-product contribution at a modeled forty percent margin", content);
}

function mountReflection() {
  const feedback = document.querySelector("[data-reflection-feedback]");
  const replies = {
    eliminate: "That may reduce complexity, but the basket analysis raises a new question: what else could change?",
    preserve: "Variety may matter to some customers, but not every item must be carried in the same way.",
    more: "The next discovery may change your perspective.",
  };
  document.querySelectorAll("[data-reflection-choice]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-reflection-choice]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
    feedback.textContent = replies[button.dataset.reflectionChoice];
  }));
}

async function start() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Data request returned ${response.status}`);
    const data = await response.json();
    const mount = (name, render) => {
      const element = document.querySelector(`[data-visual="${name}"]`);
      if (element) render(element, data);
    };
    mount("pareto", renderPareto);
    mount("long-tail", renderLongTail);
    mount("complexity", renderComplexity);
    mount("basket", renderBasket);
    mount("basket-revenue", renderBasketRevenue);
    mount("network", renderNetwork);
    const matrixExplanation = document.querySelector("[data-matrix-explanation]");
    mount("decision-matrix", (element) => renderDecisionMatrix(element, matrixExplanation));
    mount("scenarios", renderScenarios);
    mount("decision-flow", renderDecisionFlow);
    if (document.querySelector('[data-visual="financial-calculator"]')) mountFinancial(data);
    mount("association-explorer", renderAssociation);
    matrixRows = data.transactionMatrix.rows.map((row) => [...row]);
    mount("transaction-matrix", (element) => renderTransactionMatrix(element, matrixRows));
    mount("cooccurrence-heatmap", (element) => renderHeatmap(element, cooccurrence(matrixRows)));
    mount("assortment-dashboard", (element) => renderDashboard(element, data.dashboard));
    mountReflection();
  } catch (error) {
    document.querySelectorAll(".visual-mount").forEach((element) => {
      if (!element.innerHTML.trim()) {
        element.innerHTML = `<p class="error-state">This interactive exhibit could not load. The written explanation and available data table remain available.</p>`;
      }
    });
    console.error("Business case interactive exhibits could not be initialized.", error);
  }
}

start();
