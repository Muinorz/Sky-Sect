import type { SfxKey, SfxOptions } from './audio';
import {
  PROCESSING_RECIPE_MAP,
  PROCESSING_RECIPES,
  SHOP_CATEGORY_ORDER,
  TRAVELING_MERCHANTS,
} from './constants';
import {
  buildIndustryOverviewData,
  buildMerchantVisitPurchase,
  pickAutoIndustryRecipe,
} from './sectIndustry';
import type { WorldState } from './world';
import type {
  BuildingEntry,
  ProcessingRecipe,
  RawResourceKey,
  SectIndustryState,
  ShopCategoryId,
} from '../types/game';

export interface SectIndustryRuntimeContext {
  world: WorldState;
  viewMode: 0 | 1 | 2 | 3;
  isFar: boolean;
  fz: number;
  ensureIndustryState: () => SectIndustryState;
  getBuildingLv: (t: number) => number;
  findBuilding: (t: number) => BuildingEntry | undefined;
  getSectWorkBonus: () => number;
  addGems: (delta: number) => void;
  pop: (x: number, z: number, msg: string) => void;
  toast: (msg: string) => void;
  tk: (msg: string, zoneIdx?: number) => void;
  sfx: (key: SfxKey, x?: number, z?: number, opts?: SfxOptions) => void;
  onUiSync: () => void;
}

export function getFarmGrowthBonusHelper(ctx: SectIndustryRuntimeContext): number {
  const farmLv = ctx.getBuildingLv(35);
  return (ctx.fz > 0 ? 1.85 : 1) * (1 + 0.08 * Math.max(0, farmLv - 1));
}

export function getWarehouseSlotsHelper(ctx: SectIndustryRuntimeContext): number {
  const whLv = ctx.getBuildingLv(4);
  if (whLv <= 0) return 0;
  return Math.min(4, 2 + Math.floor((whLv - 1) / 2));
}

export function getShopCategoryCapHelper(ctx: SectIndustryRuntimeContext): number {
  const mktLv = Math.max(1, ctx.getBuildingLv(36));
  return 8 + 4 * mktLv;
}

export function getAutoProcessReserveHelper(ctx: SectIndustryRuntimeContext): number {
  const capR = Math.max(60, ctx.world.capR || 90);
  return Math.max(8, Math.min(28, Math.round(capR * 0.16)));
}

export function getMerchantVisitIntervalHelper(mktLv: number): number {
  return Math.max(24, 42 - Math.min(18, Math.max(0, mktLv - 1) * 3));
}

export function getMerchantBatchCapHelper(mktLv: number): number {
  return 14 + 6 * Math.max(1, mktLv);
}

export function getMerchantSellMultiplierHelper(mktLv: number): number {
  return 1 + 0.1 * Math.max(0, mktLv - 1);
}

export function getRawStock(world: WorldState, rk: RawResourceKey): number {
  if (rk === 'wood') return Math.floor(world.wood);
  if (rk === 'stone') return Math.floor(world.stone);
  if (rk === 'dirt') return Math.floor(world.dirt);
  if (rk === 'water') return Math.floor(world.water);
  return Math.floor(world.food);
}

function canAffordRecipeInputs(world: WorldState, rec: ProcessingRecipe): boolean {
  for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
    if (getRawStock(world, rk) < amt) return false;
  }
  return true;
}

function canAffordAutoRecipeInputs(
  ctx: SectIndustryRuntimeContext,
  rec: ProcessingRecipe
): boolean {
  const reserve = getAutoProcessReserveHelper(ctx);
  for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
    const floor = rk === 'food' ? 0 : reserve;
    if (getRawStock(ctx.world, rk) - amt < floor) return false;
  }
  return true;
}

function spendRecipeInputs(world: WorldState, rec: ProcessingRecipe): void {
  for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
    if (rk === 'wood') world.wood = Math.max(0, world.wood - amt);
    else if (rk === 'stone') world.stone = Math.max(0, world.stone - amt);
    else if (rk === 'dirt') world.dirt = Math.max(0, world.dirt - amt);
    else if (rk === 'water') world.water = Math.max(0, world.water - amt);
    else if (rk === 'food') world.food = Math.max(0, world.food - amt);
  }
}

function refundRecipeInputs(world: WorldState, rec: ProcessingRecipe): void {
  for (const [rk, amt] of Object.entries(rec.inputs) as [RawResourceKey, number][]) {
    if (rk === 'wood') world.wood = Math.min(world.capR, world.wood + amt);
    else if (rk === 'stone') world.stone = Math.min(world.capR, world.stone + amt);
    else if (rk === 'dirt') world.dirt = Math.min(world.capR, world.dirt + amt);
    else if (rk === 'water') world.water = Math.min(world.capR, world.water + amt);
    else if (rk === 'food') world.food += amt;
  }
}

export function getProcessingSpeedMultHelper(ctx: SectIndustryRuntimeContext): number {
  const whLv = Math.max(1, ctx.getBuildingLv(4));
  const arrivedWorkers = ctx.world.vs.filter((v) => v.proc && !v._mv).length;
  const anyWorkers = ctx.world.vs.filter((v) => v.proc).length;
  const homeStewards = ctx.world.vs.filter(
    (q) => !q.wk && q.sx && q.sx.ln === 5 && q.sx.st !== 'raid' && !q.sx.ko
  ).length;
  const sectWorkBonus = ctx.getSectWorkBonus();
  const workerMult =
    1 +
    Math.min(1.05, arrivedWorkers * 0.35) +
    (arrivedWorkers === 0 && anyWorkers > 0 ? 0.1 : 0);
  return (
    (1 + 0.14 * Math.max(0, whLv - 1)) *
    workerMult *
    (1 + Math.min(0.36, homeStewards * 0.12)) *
    (1 + sectWorkBonus)
  );
}

function startJobInFreeSlot(
  world: WorldState,
  ind: SectIndustryState,
  maxSlots: number,
  rec: ProcessingRecipe,
  autoStarted = false
): boolean {
  const used = new Set(ind.jobs.map((j) => j.slotIdx));
  let freeSlot = -1;
  for (let s = 0; s < maxSlots; s++) {
    if (!used.has(s)) {
      freeSlot = s;
      break;
    }
  }
  if (freeSlot < 0) return false;
  spendRecipeInputs(world, rec);
  ind.jobs.push({
    slotIdx: freeSlot,
    recipeId: rec.id,
    elapsedSec: 0,
    totalSec: rec.durationSec,
    autoStarted,
  });
  return true;
}

function completeMerchantPurchase(ctx: SectIndustryRuntimeContext): void {
  const ind = ctx.ensureIndustryState();
  const mktB = ctx.findBuilding(36) || ctx.findBuilding(4);
  const mktLv = ctx.getBuildingLv(36);
  const sale = buildMerchantVisitPurchase({
    ind,
    mktBonus: getMerchantSellMultiplierHelper(mktLv),
    batchCap: getMerchantBatchCapHelper(mktLv),
    worldTime: ctx.world.time,
  });
  if (!sale) {
    if (mktB && ctx.viewMode === 0) {
      ctx.pop(mktB.x, mktB.z, '😅 สินค้าหมดชั้น!');
    }
    return;
  }

  const { items, totalQty, totalCoins, receipt } = sale;
  ctx.addGems(totalCoins);
  ind.totalSoldItems += totalQty;
  ind.totalSoldCoins += totalCoins;
  ind.merchant.boughtThisVisit = true;
  ind.merchant.lastReceipt = receipt;
  ind.merchant.history = [receipt, ...ind.merchant.history].slice(0, 8);

  const summaryTxt = items
    .slice(0, 2)
    .map((it) => `${it.icon}${it.name}×${it.qty}`)
    .join(' ');
  const extraTxt = items.length > 2 ? ` +${items.length - 2} อย่าง` : '';
  if (mktB && ctx.viewMode === 0) {
    ctx.pop(mktB.x, mktB.z, `🪙+${totalCoins} (ขาย ${totalQty} ชิ้น)`);
    if (ctx.world.sectIslandVisible && !ctx.isFar) {
      ctx.world.fx.burst(mktB.x, 0.55, mktB.z, 0xffd23a, 10, 1.4, 0.08);
    }
    ctx.sfx('coin', mktB.x, mktB.z, { vol: 0.72 });
  }
  ctx.toast(`🧳 ${ind.merchant.merchantName} เหมาซื้อ ${summaryTxt}${extraTxt} (+🪙${totalCoins})`);
  ctx.tk(`🧳 ${ind.merchant.merchantName} แวะร้านค้าซื้อ ${totalQty} ชิ้น (+🪙${totalCoins})`, -1);
}

export function tickIndustryHelper(ctx: SectIndustryRuntimeContext): void {
  const ind = ctx.ensureIndustryState();
  const maxSlots = getWarehouseSlotsHelper(ctx);
  const speed = getProcessingSpeedMultHelper(ctx);

  if (maxSlots > 0 && ind.jobs.length > 0) {
    for (let i = ind.jobs.length - 1; i >= 0; i--) {
      const job = ind.jobs[i];
      job.elapsedSec += speed;
      if (job.elapsedSec >= job.totalSec) {
        const rec = PROCESSING_RECIPE_MAP[job.recipeId];
        ind.jobs.splice(i, 1);
        if (rec) {
          ind.stock[rec.id] = (ind.stock[rec.id] || 0) + 1;
          ind.totalProcessed += 1;
          const wh = ctx.findBuilding(4);
          if (wh && ctx.viewMode === 0) {
            ctx.pop(wh.x, wh.z, `${rec.icon} ${rec.name} +1`);
            if (ctx.world.sectIslandVisible && !ctx.isFar) {
              ctx.world.fx.burst(wh.x, 0.42, wh.z, 0xffe08a, 5, 0.9, 0.06);
            }
          }
        }
      }
    }
  }

  const catCap = getShopCategoryCapHelper(ctx);
  if (maxSlots > 0 && ind.jobs.length < maxSlots) {
    for (let qi = 0; qi < ind.manualQueue.length && ind.jobs.length < maxSlots; ) {
      const recId = ind.manualQueue[qi];
      const rec = PROCESSING_RECIPE_MAP[recId];
      if (!rec) {
        ind.manualQueue.splice(qi, 1);
        continue;
      }
      if (
        canAffordRecipeInputs(ctx.world, rec) &&
        startJobInFreeSlot(ctx.world, ind, maxSlots, rec, false)
      ) {
        ind.manualQueue.splice(qi, 1);
      } else {
        qi++;
      }
    }

    if (ind.autoProcess) {
      const whLv = Math.max(1, ctx.getBuildingLv(4));
      const reserve = getAutoProcessReserveHelper(ctx);
      let guard = 0;
      while (ind.jobs.length < maxSlots && guard < 8) {
        guard++;
        const nextRec = pickAutoIndustryRecipe({
          ind,
          catCap,
          whLv,
          reserve,
          capR: ctx.world.capR,
          getRawStock: (rk) => getRawStock(ctx.world, rk),
          canAffordAuto: (rec) => canAffordAutoRecipeInputs(ctx, rec),
        });
        if (!nextRec) break;
        if (!startJobInFreeSlot(ctx.world, ind, maxSlots, nextRec, true)) break;
      }
    }
  }

  const mktLv = ctx.getBuildingLv(36);
  const visitInterval = getMerchantVisitIntervalHelper(mktLv);
  const totalCap = catCap * SHOP_CATEGORY_ORDER.length;
  const totalStock = PROCESSING_RECIPES.reduce((s, r) => s + Math.max(0, ind.stock[r.id] || 0), 0);
  const merch = ind.merchant;
  merch.visitIntervalSec = visitInterval;

  if (!merch.active) {
    merch.phase = 'idle';
    if (totalStock >= Math.max(10, Math.floor(totalCap * 0.65)) && merch.nextVisitInSec > 8) {
      merch.nextVisitInSec = 8;
    }
    merch.nextVisitInSec = Math.max(0, merch.nextVisitInSec - 1);
    if (merch.nextVisitInSec <= 0) {
      if (totalStock > 0 && !ctx.world.merchantNpc) {
        const mIdx = Math.floor(Math.random() * TRAVELING_MERCHANTS.length);
        const mDef = TRAVELING_MERCHANTS[mIdx];
        const browseSec = 4;
        merch.active = true;
        merch.phase = 'arriving';
        merch.phaseT = 0;
        merch.boughtThisVisit = false;
        merch.merchantName = mDef.name;
        merch.merchantTitle = mDef.title;
        ctx.world.spawnMerchantNpc(
          mIdx,
          () => {
            const cur = ctx.ensureIndustryState();
            cur.merchant.phase = 'browsing';
            cur.merchant.phaseT = browseSec;
            if (ctx.world.merchantNpc) {
              ctx.world.merchantNpc.browseDur = browseSec;
              ctx.world.merchantNpc.browseElapsed = 0;
            }
            const b = ctx.findBuilding(36) || ctx.findBuilding(4);
            if (b && ctx.viewMode === 0) {
              ctx.pop(b.x, b.z, `🧳 ${mDef.name} มาซื้อสินค้า!`);
            }
          },
          mDef.name,
          browseSec
        );
        ctx.tk(`🧳 ${mDef.name} (${mDef.title}) เปิดประตูมิติการค้าแวะมาชมสินค้าที่ร้านค้าสำนัก...`, -1);
      } else {
        merch.nextVisitInSec = 5;
      }
    }
  } else if (!ctx.world.merchantNpc) {
    merch.active = false;
    merch.phase = 'idle';
    merch.phaseT = 0;
    merch.nextVisitInSec = visitInterval;
  } else if (merch.phase === 'browsing') {
    merch.phaseT -= 1;
    if (merch.phaseT <= 0) {
      completeMerchantPurchase(ctx);
      merch.phase = 'leaving';
      merch.phaseT = 0;
      merch.nextVisitInSec = visitInterval;
      ctx.world.setMerchantLeaving();
    }
  }
}

export function getActiveWarehouseJobsHelper(ctx: SectIndustryRuntimeContext): {
  slotIdx: number;
  recipeName: string;
  icon: string;
  pct: number;
  remSec: number;
}[] {
  const ind = ctx.ensureIndustryState();
  const speed = Math.max(0.1, getProcessingSpeedMultHelper(ctx));
  return ind.jobs.map((job) => {
    const rec = PROCESSING_RECIPE_MAP[job.recipeId];
    const pct = Math.max(0, Math.min(100, Math.round((job.elapsedSec / Math.max(1, job.totalSec)) * 100)));
    const remSec = Math.max(0, (job.totalSec - job.elapsedSec) / speed);
    return {
      slotIdx: job.slotIdx,
      recipeName: rec?.name || job.recipeId,
      icon: rec?.icon || '📦',
      pct,
      remSec,
    };
  });
}

export function queueProcessingRecipeHelper(
  ctx: SectIndustryRuntimeContext,
  recipeId: string
): boolean {
  const rec = PROCESSING_RECIPE_MAP[recipeId];
  if (!rec) return false;
  const maxSlots = getWarehouseSlotsHelper(ctx);
  const whLv = ctx.getBuildingLv(4);
  if (maxSlots <= 0) {
    ctx.toast('ยังไม่มีหอคลังแปรรูป');
    return false;
  }
  if (rec.minWarehouseLv && whLv < rec.minWarehouseLv) {
    ctx.toast(`ต้องอัปเกรดหอคลังเป็น Lv.${rec.minWarehouseLv} ก่อน`);
    return false;
  }
  const ind = ctx.ensureIndustryState();
  if (ind.jobs.length < maxSlots && canAffordRecipeInputs(ctx.world, rec)) {
    startJobInFreeSlot(ctx.world, ind, maxSlots, rec, false);
    ctx.toast(`⚙️ เริ่มแปรรูป ${rec.icon} ${rec.name} แล้ว`);
    ctx.onUiSync();
    return true;
  }
  if (ind.manualQueue.length >= 6) {
    ctx.toast('คิวแปรรูปเต็มแล้ว (สูงสุด 6 รายการ)');
    return false;
  }
  ind.manualQueue.push(recipeId);
  ctx.toast(`📥 เพิ่ม ${rec.icon} ${rec.name} เข้าคิวแปรรูปแล้ว`);
  ctx.onUiSync();
  return true;
}

export function cancelProcessingJobHelper(
  ctx: SectIndustryRuntimeContext,
  slotIdx: number
): boolean {
  const ind = ctx.ensureIndustryState();
  const idx = ind.jobs.findIndex((j) => j.slotIdx === slotIdx);
  if (idx < 0) return false;
  const [job] = ind.jobs.splice(idx, 1);
  const rec = PROCESSING_RECIPE_MAP[job.recipeId];
  if (rec) refundRecipeInputs(ctx.world, rec);
  ctx.onUiSync();
  return true;
}

export function removeManualQueueAtHelper(
  ctx: SectIndustryRuntimeContext,
  index: number
): void {
  const ind = ctx.ensureIndustryState();
  if (index >= 0 && index < ind.manualQueue.length) {
    ind.manualQueue.splice(index, 1);
    ctx.onUiSync();
  }
}

export function toggleIndustryAutoHelper(ctx: SectIndustryRuntimeContext): boolean {
  const ind = ctx.ensureIndustryState();
  ind.autoProcess = !ind.autoProcess;
  ctx.onUiSync();
  return ind.autoProcess;
}

export function toggleShopCategoryHelper(
  ctx: SectIndustryRuntimeContext,
  cat: ShopCategoryId
): boolean {
  const ind = ctx.ensureIndustryState();
  ind.enabledCategories[cat] = !ind.enabledCategories[cat];
  ctx.onUiSync();
  return ind.enabledCategories[cat];
}

export function getIndustryOverviewHelper(ctx: SectIndustryRuntimeContext) {
  const ind = ctx.ensureIndustryState();
  const mktLv = ctx.getBuildingLv(36);
  const procWorkers = ctx.world.vs.filter((v) => !!v.proc);
  return buildIndustryOverviewData({
    ind,
    whLv: ctx.getBuildingLv(4),
    farmLv: ctx.getBuildingLv(35),
    mktLv,
    maxSlots: getWarehouseSlotsHelper(ctx),
    speedMult: getProcessingSpeedMultHelper(ctx),
    catCap: getShopCategoryCapHelper(ctx),
    reservePerRes: getAutoProcessReserveHelper(ctx),
    mktBonus: getMerchantSellMultiplierHelper(mktLv),
    merchantBatchCap: getMerchantBatchCapHelper(mktLv),
    procWorkersCount: procWorkers.length,
    arrivedWorkersCount: procWorkers.filter((v) => !v._mv).length,
    capR: ctx.world.capR,
    stocks: {
      wood: ctx.world.wood,
      stone: ctx.world.stone,
      dirt: ctx.world.dirt,
      water: ctx.world.water,
      food: ctx.world.food,
    },
    nodes: ctx.world.nodes,
    fz: ctx.fz,
    canAffordAuto: (r) => canAffordAutoRecipeInputs(ctx, r),
  });
}
