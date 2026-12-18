import {
  PROCESSING_RECIPE_MAP,
  PROCESSING_RECIPES,
  RAW_RESOURCE_META,
  SHOP_CATEGORIES,
  SHOP_CATEGORY_ORDER,
  TRAVELING_MERCHANTS,
} from './constants';
import type {
  MerchantSaleItem,
  MerchantVisitReceipt,
  ProcessingRecipe,
  RawResourceKey,
  SectIndustryState,
  ShopCategoryId,
} from '../types/game';

export function createDefaultIndustryState(): SectIndustryState {
  return {
    autoProcess: true,
    categoryCycleIdx: 0,
    jobs: [],
    manualQueue: [],
    stock: {},
    enabledCategories: {
      food: true,
      build: true,
      utility: true,
      weapon: true,
      armor: true,
    },
    totalProcessed: 0,
    totalSoldItems: 0,
    totalSoldCoins: 0,
    merchant: {
      active: false,
      phase: 'idle',
      phaseT: 0,
      boughtThisVisit: false,
      merchantName: TRAVELING_MERCHANTS[0].name,
      merchantTitle: TRAVELING_MERCHANTS[0].title,
      nextVisitInSec: 18,
      visitIntervalSec: 42,
      lastReceipt: null,
      history: [],
    },
  };
}

export function normalizeIndustryState(cur?: SectIndustryState | null): SectIndustryState {
  const def = createDefaultIndustryState();
  if (!cur || typeof cur !== 'object') {
    return def;
  }
  if (typeof cur.autoProcess !== 'boolean') cur.autoProcess = true;
  if (typeof cur.categoryCycleIdx !== 'number' || !Number.isFinite(cur.categoryCycleIdx)) {
    cur.categoryCycleIdx = 0;
  }
  if (!Array.isArray(cur.jobs)) cur.jobs = [];
  if (!Array.isArray(cur.manualQueue)) cur.manualQueue = [];
  if (!cur.stock || typeof cur.stock !== 'object') cur.stock = {};
  if (!cur.enabledCategories || typeof cur.enabledCategories !== 'object') {
    cur.enabledCategories = { ...def.enabledCategories };
  } else {
    for (const cat of SHOP_CATEGORY_ORDER) {
      if (typeof cur.enabledCategories[cat] !== 'boolean') {
        cur.enabledCategories[cat] = true;
      }
    }
  }
  if (typeof cur.totalProcessed !== 'number') cur.totalProcessed = 0;
  if (typeof cur.totalSoldItems !== 'number') cur.totalSoldItems = 0;
  if (typeof cur.totalSoldCoins !== 'number') cur.totalSoldCoins = 0;
  if (!cur.merchant || typeof cur.merchant !== 'object') {
    cur.merchant = { ...def.merchant };
  } else {
    if (typeof cur.merchant.active !== 'boolean') cur.merchant.active = false;
    if (!cur.merchant.phase) cur.merchant.phase = 'idle';
    if (typeof cur.merchant.phaseT !== 'number' || !Number.isFinite(cur.merchant.phaseT)) {
      cur.merchant.phaseT = 0;
    }
    if (typeof cur.merchant.boughtThisVisit !== 'boolean') cur.merchant.boughtThisVisit = false;
    if (!cur.merchant.merchantName) cur.merchant.merchantName = def.merchant.merchantName;
    if (!cur.merchant.merchantTitle) cur.merchant.merchantTitle = def.merchant.merchantTitle;
    if (typeof cur.merchant.nextVisitInSec !== 'number' || !Number.isFinite(cur.merchant.nextVisitInSec)) {
      cur.merchant.nextVisitInSec = def.merchant.nextVisitInSec;
    } else if (cur.merchant.nextVisitInSec > 45) {
      cur.merchant.nextVisitInSec = 42;
    }
    if (typeof cur.merchant.visitIntervalSec !== 'number' || !Number.isFinite(cur.merchant.visitIntervalSec)) {
      cur.merchant.visitIntervalSec = def.merchant.visitIntervalSec;
    }
    if (!Array.isArray(cur.merchant.history)) cur.merchant.history = [];
  }
  return cur;
}

export function getIndustryCategoryStockAndQueuedCount(cat: ShopCategoryId, ind: SectIndustryState): number {
  let total = 0;
  for (const rec of PROCESSING_RECIPES) {
    if (rec.category === cat) {
      total += ind.stock[rec.id] || 0;
    }
  }
  for (const job of ind.jobs) {
    const rec = PROCESSING_RECIPE_MAP[job.recipeId];
    if (rec?.category === cat) total += 1;
  }
  return total;
}

export function pickAutoIndustryRecipe(params: {
  ind: SectIndustryState;
  catCap: number;
  whLv: number;
  reserve: number;
  capR: number;
  getRawStock: (rk: RawResourceKey) => number;
  canAffordAuto: (rec: ProcessingRecipe) => boolean;
}): ProcessingRecipe | null {
  const { ind, catCap, whLv, reserve, capR, getRawStock, canAffordAuto } = params;
  const eligible = PROCESSING_RECIPES.filter((rec) => {
    if (rec.minWarehouseLv && whLv < rec.minWarehouseLv) return false;
    if (!ind.enabledCategories[rec.category]) return false;
    if (!canAffordAuto(rec)) return false;
    return getIndustryCategoryStockAndQueuedCount(rec.category, ind) < catCap;
  });
  if (!eligible.length) return null;

  const safeCapR = Math.max(60, capR || 90);
  const n = PROCESSING_RECIPES.length;
  const cursor = ind.categoryCycleIdx || 0;
  let bestRec: ProcessingRecipe | null = null;
  let bestScore = 1e9;

  for (let offset = 0; offset < n; offset++) {
    const idx = (cursor + offset) % n;
    const rec = PROCESSING_RECIPES[idx];
    if (!eligible.includes(rec)) continue;

    const itemStock = (ind.stock[rec.id] || 0) + ind.jobs.filter((j) => j.recipeId === rec.id).length;
    const catStock = getIndustryCategoryStockAndQueuedCount(rec.category, ind);

    let surplusRatioSum = 0;
    let inputKinds = 0;
    for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
      const floor = rk === 'food' ? 0 : reserve;
      const denom = rk === 'food' ? 45 : Math.max(20, safeCapR - reserve);
      const surplus = Math.max(0, getRawStock(rk) - floor - amt);
      surplusRatioSum += Math.min(1.5, surplus / denom);
      inputKinds++;
    }
    const avgSurplus = inputKinds > 0 ? surplusRatioSum / inputKinds : 0;
    const tierBonus = (rec.minWarehouseLv || 1) * 1.2 + rec.basePrice * 0.04;

    const score = itemStock * 10 + catStock * 1.2 - avgSurplus * 9 - tierBonus + offset * 0.01;
    if (score < bestScore) {
      bestScore = score;
      bestRec = rec;
    }
  }

  if (bestRec) {
    const chosenIdx = PROCESSING_RECIPES.indexOf(bestRec);
    ind.categoryCycleIdx = (chosenIdx + 1) % n;
  }
  return bestRec;
}

export function buildMerchantVisitPurchase(params: {
  ind: SectIndustryState;
  mktBonus: number;
  batchCap: number;
  worldTime: number;
}): {
  items: MerchantSaleItem[];
  totalQty: number;
  totalCoins: number;
  receipt: MerchantVisitReceipt;
} | null {
  const { ind, mktBonus, batchCap, worldTime } = params;
  const stocked = PROCESSING_RECIPES.filter((r) => (ind.stock[r.id] || 0) > 0);
  if (!stocked.length) return null;

  const totalAvail = stocked.reduce((s, r) => s + Math.max(0, ind.stock[r.id] || 0), 0);
  const ordered = stocked
    .slice()
    .sort((a, b) => (ind.stock[b.id] || 0) - (ind.stock[a.id] || 0) + (Math.random() - 0.5) * 0.5);

  const qtyById = new Map<string, number>();
  if (totalAvail <= batchCap) {
    for (const rec of ordered) {
      qtyById.set(rec.id, Math.max(0, ind.stock[rec.id] || 0));
    }
  } else {
    let remaining = batchCap;
    for (const rec of ordered) {
      if (remaining <= 0) break;
      const avail = Math.max(0, ind.stock[rec.id] || 0);
      const share = Math.max(1, Math.round((avail / totalAvail) * batchCap));
      const take = Math.min(avail, remaining, share);
      if (take > 0) {
        qtyById.set(rec.id, take);
        remaining -= take;
      }
    }
    for (const rec of ordered) {
      if (remaining <= 0) break;
      const avail = Math.max(0, ind.stock[rec.id] || 0);
      const cur = qtyById.get(rec.id) || 0;
      const extra = Math.min(remaining, avail - cur);
      if (extra > 0) {
        qtyById.set(rec.id, cur + extra);
        remaining -= extra;
      }
    }
  }

  const items: MerchantSaleItem[] = [];
  let totalQty = 0;
  let totalCoins = 0;

  for (const rec of ordered) {
    const qty = qtyById.get(rec.id) || 0;
    if (qty <= 0) continue;
    const avail = Math.max(0, ind.stock[rec.id] || 0);
    ind.stock[rec.id] = Math.max(0, avail - qty);
    const unitPrice = Math.max(1, Math.round(rec.basePrice * mktBonus));
    const itemCoins = unitPrice * qty;
    items.push({
      recipeId: rec.id,
      name: rec.name,
      icon: rec.icon,
      category: rec.category,
      qty,
      unitPrice,
      totalCoins: itemCoins,
    });
    totalQty += qty;
    totalCoins += itemCoins;
  }

  if (!items.length || totalCoins <= 0) return null;

  const receipt: MerchantVisitReceipt = {
    id: `m_${Math.round(worldTime)}_${Math.floor(Math.random() * 10000)}`,
    merchantName: ind.merchant.merchantName,
    merchantTitle: ind.merchant.merchantTitle,
    atSec: Math.round(worldTime),
    items,
    totalQty,
    totalCoins,
  };

  return { items, totalQty, totalCoins, receipt };
}

export function buildIndustryOverviewData(params: {
  ind: SectIndustryState;
  whLv: number;
  farmLv: number;
  mktLv: number;
  maxSlots: number;
  speedMult: number;
  catCap: number;
  reservePerRes: number;
  mktBonus: number;
  merchantBatchCap: number;
  procWorkersCount: number;
  arrivedWorkersCount: number;
  capR: number;
  stocks: Record<RawResourceKey, number>;
  nodes: { t: number; hp: number }[];
  fz: number;
  canAffordAuto: (rec: ProcessingRecipe) => boolean;
}) {
  const {
    ind,
    whLv,
    farmLv,
    mktLv,
    maxSlots,
    speedMult,
    catCap,
    reservePerRes,
    mktBonus,
    merchantBatchCap,
    procWorkersCount,
    arrivedWorkersCount,
    capR,
    stocks,
    nodes,
    fz,
    canAffordAuto,
  } = params;
  const totalCap = catCap * SHOP_CATEGORY_ORDER.length;

  const factories = (
    [
      { nt: 0, rk: 'wood' as RawResourceKey, stock: Math.floor(stocks.wood) },
      { nt: 1, rk: 'stone' as RawResourceKey, stock: Math.floor(stocks.stone) },
      { nt: 3, rk: 'dirt' as RawResourceKey, stock: Math.floor(stocks.dirt) },
      { nt: 4, rk: 'water' as RawResourceKey, stock: Math.floor(stocks.water) },
    ]
  ).map(({ nt, rk, stock }) => {
    const nodeCount = nodes.filter((n) => n.t === nt).length;
    const readyCount = nodes.filter((n) => n.t === nt && n.hp > 0).length;
    const meta = RAW_RESOURCE_META[rk];
    return {
      nodeType: nt,
      resourceKey: rk,
      name: meta.factoryName,
      resName: meta.name,
      icon: meta.icon,
      nodeCount,
      readyCount,
      stock,
      cap: capR,
    };
  });

  const jobs = ind.jobs.map((j) => {
    const rec = PROCESSING_RECIPE_MAP[j.recipeId];
    const pct = Math.max(0, Math.min(100, Math.round((j.elapsedSec / Math.max(1, j.totalSec)) * 100)));
    const remSec = Math.max(0, (j.totalSec - j.elapsedSec) / Math.max(0.1, speedMult));
    return {
      slotIdx: j.slotIdx,
      recipeId: j.recipeId,
      name: rec?.name || j.recipeId,
      icon: rec?.icon || '📦',
      category: rec?.category || ('utility' as ShopCategoryId),
      pct,
      remSec,
      totalSec: j.totalSec,
    };
  });

  const stockedItems: Array<{
    id: string;
    icon: string;
    name: string;
    qty: number;
    unitPrice: number;
    subtotalCoins: number;
  }> = [];

  const categories = SHOP_CATEGORY_ORDER.map((catId) => {
    const meta = SHOP_CATEGORIES[catId];
    const recipes = PROCESSING_RECIPES.filter((r) => r.category === catId).map((r) => {
      const qty = ind.stock[r.id] || 0;
      const locked = Boolean(r.minWarehouseLv && whLv < r.minWarehouseLv);
      const canAfford = !locked && canAffordAuto(r);
      const unitSell = Math.max(1, Math.round(r.basePrice * mktBonus));
      if (qty > 0) {
        stockedItems.push({
          id: r.id,
          icon: r.icon,
          name: r.name,
          qty,
          unitPrice: unitSell,
          subtotalCoins: unitSell * qty,
        });
      }
      return {
        ...r,
        stock: qty,
        locked,
        canAfford,
        effectiveDurationSec: Math.max(1, Math.round((r.durationSec / Math.max(0.1, speedMult)) * 10) / 10),
        unitSellPrice: unitSell,
      };
    });
    const totalCategoryStock = recipes.reduce((s, r) => s + r.stock, 0);
    return {
      ...meta,
      enabled: ind.enabledCategories[catId],
      totalStock: totalCategoryStock,
      cap: catCap,
      recipes,
    };
  });

  stockedItems.sort((a, b) => b.qty - a.qty);
  const totalStock = categories.reduce((s, c) => s + c.totalStock, 0);
  const stockValueCoins = stockedItems.reduce((s, it) => s + it.subtotalCoins, 0);
  const hasAnySurplus =
    stocks.food >= 2 || factories.some((f) => f.stock > reservePerRes + 3);

  return {
    whLv,
    farmLv,
    mktLv,
    maxSlots,
    speedMult,
    reservePerRes,
    hasAnySurplus,
    activeWorkerCount: procWorkersCount,
    arrivedWorkerCount: arrivedWorkersCount,
    autoProcess: ind.autoProcess,
    manualQueue: ind.manualQueue.map((id, idx) => ({
      idx,
      recipeId: id,
      name: PROCESSING_RECIPE_MAP[id]?.name || id,
      icon: PROCESSING_RECIPE_MAP[id]?.icon || '📦',
    })),
    jobs,
    factories,
    foodStock: Math.floor(stocks.food),
    farmCropTotal: nodes.filter((n) => n.t === 2).length,
    farmCropReady: nodes.filter((n) => n.t === 2 && n.hp > 0).length,
    farmFertilized: fz > 0,
    farmFertRemainSec: fz,
    categories,
    stockedItems,
    totalStock,
    totalCap,
    stockValueCoins,
    merchantBatchCap,
    totalProcessed: ind.totalProcessed,
    totalSoldItems: ind.totalSoldItems,
    totalSoldCoins: ind.totalSoldCoins,
    mktBonusPct: Math.round((mktBonus - 1) * 100),
    merchant: {
      ...ind.merchant,
    },
  };
}
