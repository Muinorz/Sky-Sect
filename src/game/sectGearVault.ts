import {
  awakenSealedWeapon,
  canEquipGear,
  createStarterGearItem,
  ensureDiscipleGear,
  gearScore,
  sanitizeLegacyGearElement,
} from './gear';
import { hasLineage } from './lineages';
import type {
  DiscipleData,
  EquipAwakenResult,
  GearItem,
  GearSlot,
  VillagerEntity,
} from '../types/game';

export const MAX_WEAPON_VAULT = 40;
export const MAX_GEAR_VAULT = MAX_WEAPON_VAULT;

export interface GearVaultContext {
  inv: GearItem[];
  disciples: VillagerEntity[];
  sectPower: number;
  maxHpOf: (d: DiscipleData) => number;
  getGearSellCoins: (item: GearItem) => number;
  addGems: (delta: number) => void;
  refreshOrb: (v: VillagerEntity) => void;
  getEntityId: (v: VillagerEntity) => number;
  isSectView: () => boolean;
  pop: (x: number, z: number, msg: string) => void;
  toast: (msg: string) => void;
  sfx: (key: 'ui' | 'coin' | 'awaken') => void;
  onUiSync: () => void;
}

export function storeWeaponInVault(
  inv: GearItem[],
  item: GearItem,
  getGearSellCoins: (it: GearItem) => number
): { stored: boolean; soldCoins: number } {
  if (item.personal) {
    const coins = getGearSellCoins(item);
    return { stored: false, soldCoins: coins };
  }
  if (!inv.some((x) => x.id === item.id)) {
    inv.unshift(item);
  }
  let soldCoins = 0;
  if (inv.length > MAX_WEAPON_VAULT) {
    inv.sort((a, b) => gearScore(b) - gearScore(a));
    while (inv.length > MAX_WEAPON_VAULT) {
      const evicted = inv.pop();
      if (evicted) {
        soldCoins += getGearSellCoins(evicted);
      }
    }
  }
  return { stored: inv.some((x) => x.id === item.id), soldCoins };
}

export function migrateGearVaultHelper(ctx: GearVaultContext): void {
  const seen = new Set<string>();
  const kept: GearItem[] = [];
  let soldCoins = 0;

  for (const it of ctx.inv) {
    if (!it || !it.id || seen.has(it.id)) continue;
    seen.add(it.id);
    sanitizeLegacyGearElement(it);
    if (it.sealed && it.slot === 'weapon') {
      const matchD =
        ctx.disciples.find((v) => v.sx && (it.ln == null || v.sx.ln === it.ln))?.sx ??
        ({ ln: hasLineage(it.ln) ? it.ln : 0 } as DiscipleData);
      awakenSealedWeapon(it, matchD, ctx.sectPower);
    }
    if (!it.personal) {
      kept.push(it);
    } else {
      soldCoins += ctx.getGearSellCoins(it);
    }
  }

  kept.sort((a, b) => gearScore(b) - gearScore(a));
  while (kept.length > MAX_WEAPON_VAULT) {
    const evicted = kept.pop();
    if (evicted) soldCoins += ctx.getGearSellCoins(evicted);
  }

  ctx.inv.splice(0, ctx.inv.length, ...kept);
  if (soldCoins > 0) {
    ctx.addGems(soldCoins);
  }
}

export function autoLootAndEquipGearHelper(
  ctx: GearVaultContext,
  item: GearItem,
  preferredV?: VillagerEntity | null,
  opts?: { silent?: boolean; depth?: number }
): { equippedOn: VillagerEntity | null; equippedName?: string; upgraded: boolean; soldCoins: number } {
  const depth = opts?.depth ?? 0;

  if (item.sealed && item.slot === 'weapon') {
    const matchD =
      (preferredV?.sx && (item.ln == null || preferredV.sx.ln === item.ln) ? preferredV.sx : undefined) ??
      ctx.disciples.find((v) => v.sx && (item.ln == null || v.sx.ln === item.ln))?.sx ??
      ({ ln: hasLineage(item.ln) ? item.ln : 0 } as DiscipleData);
    awakenSealedWeapon(item, matchD, ctx.sectPower);
  }

  let target: VillagerEntity | null = null;
  let targetCurScore = Infinity;

  if (preferredV?.sx && canEquipGear(preferredV.sx, item).ok) {
    ensureDiscipleGear(preferredV.sx, ctx.inv);
    const prefCur = preferredV.sx.eq?.[item.slot];
    const prefScore = prefCur ? gearScore(prefCur, preferredV.sx.ln) : 0;
    const newPrefScore = gearScore(item, preferredV.sx.ln);
    if (newPrefScore > prefScore) {
      target = preferredV;
      targetCurScore = prefScore;
    }
  }

  if (!target) {
    for (const v of ctx.disciples) {
      const d = v.sx;
      if (!d || !canEquipGear(d, item).ok) continue;
      ensureDiscipleGear(d, ctx.inv);
      const cur = d.eq?.[item.slot];
      const curScore = cur ? gearScore(cur, d.ln) : 0;
      const newScoreForD = gearScore(item, d.ln);
      if (newScoreForD > curScore && curScore < targetCurScore) {
        target = v;
        targetCurScore = curScore;
      }
    }
  }

  if (!target || !target.sx) {
    if (!item.personal && (item.rarity >= 1 || (item.lv || 1) >= 4)) {
      const vaultRes = storeWeaponInVault(ctx.inv, item, ctx.getGearSellCoins);
      if (vaultRes.soldCoins > 0) ctx.addGems(vaultRes.soldCoins);
      return { equippedOn: null, upgraded: false, soldCoins: vaultRes.soldCoins };
    }
    const soldCoins = ctx.getGearSellCoins(item);
    if (soldCoins > 0) ctx.addGems(soldCoins);
    return { equippedOn: null, upgraded: false, soldCoins };
  }

  const td = target.sx;
  const prev = td.eq?.[item.slot];
  const prevMaxHp = Math.max(1, ctx.maxHpOf(td));
  const hpRatio = Math.max(0.1, Math.min(1, td.hp / prevMaxHp));
  td.eq = td.eq || {};
  td.eq[item.slot] = item;
  const newMaxHp = Math.max(1, ctx.maxHpOf(td));
  td.hp = hpRatio >= 0.99 ? newMaxHp : Math.min(newMaxHp, Math.max(1, Math.round(hpRatio * newMaxHp)));
  ctx.refreshOrb(target);

  if (!opts?.silent && ctx.isSectView()) {
    ctx.pop(target.m.position.x, target.m.position.z, `⬆️ ${item.icon} ${item.name}`);
  }

  let cascadedSold = 0;
  if (prev && (!prev.personal || (prev.lv || 1) > 1 || prev.rarity > 0) && depth < 16) {
    const sub = autoLootAndEquipGearHelper(ctx, prev, undefined, { silent: true, depth: depth + 1 });
    cascadedSold = sub.soldCoins;
  }

  return {
    equippedOn: target,
    equippedName: td.name || `ศิษย์ #${ctx.getEntityId(target)}`,
    upgraded: true,
    soldCoins: cascadedSold,
  };
}

export function equipVaultItemWithAwakenHelper(
  ctx: GearVaultContext,
  v: VillagerEntity,
  itemId: string,
  silent = false
): EquipAwakenResult {
  const d = v.sx;
  if (!d) return { ok: false, wasSealed: false };
  const idx = ctx.inv.findIndex((it) => it.id === itemId);
  if (idx < 0) return { ok: false, wasSealed: false };

  const item = ctx.inv[idx];
  const wasSealed = Boolean(item.sealed);
  const sealTier = item.sealTier;
  if (wasSealed && item.slot === 'weapon') {
    awakenSealedWeapon(item, d, ctx.sectPower);
  }

  const check = canEquipGear(d, item);
  if (!check.ok) {
    if (!silent && check.reason) {
      ctx.toast(check.reason);
    }
    return { ok: false, wasSealed, sealTier };
  }

  ctx.inv.splice(idx, 1);
  ensureDiscipleGear(d, ctx.inv);
  const prevWeapon = d.eq?.[item.slot];
  const prevScore = prevWeapon ? gearScore(prevWeapon, d.ln) : 0;

  const prevMaxHp = Math.max(1, ctx.maxHpOf(d));
  const hpRatio = Math.max(0.1, Math.min(1, d.hp / prevMaxHp));
  d.eq = d.eq || {};
  d.eq[item.slot] = item;
  const newMaxHp = Math.max(1, ctx.maxHpOf(d));
  d.hp = hpRatio >= 0.99 ? newMaxHp : Math.min(newMaxHp, Math.max(1, Math.round(hpRatio * newMaxHp)));
  ctx.refreshOrb(v);

  if (prevWeapon && !prevWeapon.personal) {
    const vaultRes = storeWeaponInVault(ctx.inv, prevWeapon, ctx.getGearSellCoins);
    if (vaultRes.soldCoins > 0) ctx.addGems(vaultRes.soldCoins);
  }

  if (!silent) {
    ctx.sfx(wasSealed ? 'awaken' : 'ui');
    ctx.toast(`⚔️ ${d.name || 'ศิษย์'} สวมใส่ ${item.icon} ${item.name} แล้ว`);
  }
  ctx.onUiSync();

  return {
    ok: true,
    wasSealed,
    sealTier,
    item,
    prevWeapon,
    prevScore,
  };
}

export function unequipSlotToVaultHelper(
  ctx: GearVaultContext,
  v: VillagerEntity,
  slot: GearSlot
): boolean {
  const d = v.sx;
  if (!d) return false;
  ensureDiscipleGear(d, ctx.inv);
  const cur = d.eq?.[slot];
  if (!cur) return false;
  if (cur.personal) {
    ctx.toast('อุปกรณ์พื้นฐานประจำตัวไม่สามารถถอดเก็บได้');
    return false;
  }

  const vaultRes = storeWeaponInVault(ctx.inv, cur, ctx.getGearSellCoins);
  if (vaultRes.soldCoins > 0) ctx.addGems(vaultRes.soldCoins);

  const prevMaxHp = Math.max(1, ctx.maxHpOf(d));
  const hpRatio = Math.max(0.1, Math.min(1, d.hp / prevMaxHp));
  d.eq = d.eq || {};
  d.eq[slot] = createStarterGearItem(slot, d.ln, 1, 0);
  const newMaxHp = Math.max(1, ctx.maxHpOf(d));
  d.hp = hpRatio >= 0.99 ? newMaxHp : Math.min(newMaxHp, Math.max(1, Math.round(hpRatio * newMaxHp)));
  ctx.refreshOrb(v);

  ctx.sfx('ui');
  ctx.toast(`🎒 เก็บ ${cur.icon} ${cur.name} เข้าคลังสำรองแล้ว`);
  ctx.onUiSync();
  return true;
}

export function salvageVaultItemHelper(ctx: GearVaultContext, itemId: string): number {
  const idx = ctx.inv.findIndex((it) => it.id === itemId);
  if (idx < 0) return 0;
  const [removed] = ctx.inv.splice(idx, 1);
  const coins = ctx.getGearSellCoins(removed);
  if (coins > 0) ctx.addGems(coins);
  ctx.sfx('coin');
  ctx.toast(`🪙 ขาย ${removed.icon} ${removed.name} ได้ +${coins.toLocaleString('en')} 🪙`);
  ctx.onUiSync();
  return coins;
}

export function salvageVaultItemsByIdsHelper(
  ctx: GearVaultContext,
  itemIds: string[]
): { count: number; total: number } {
  if (!itemIds.length) return { count: 0, total: 0 };
  const targetIds = new Set(itemIds);
  let count = 0;
  let total = 0;
  const remaining: GearItem[] = [];
  for (const it of ctx.inv) {
    if (targetIds.has(it.id)) {
      count++;
      total += ctx.getGearSellCoins(it);
    } else {
      remaining.push(it);
    }
  }
  ctx.inv.splice(0, ctx.inv.length, ...remaining);
  if (total > 0) ctx.addGems(total);
  if (count > 0) {
    ctx.sfx('coin');
    ctx.toast(`🪙 ขายอุปกรณ์ ${count} ชิ้น ได้ +${total.toLocaleString('en')} 🪙`);
    ctx.onUiSync();
  }
  return { count, total };
}

export function salvageVaultLowRarityHelper(ctx: GearVaultContext, maxRarity: 0 | 1 = 0): number {
  const ids = ctx.inv.filter((it) => it.rarity <= maxRarity).map((it) => it.id);
  return salvageVaultItemsByIdsHelper(ctx, ids).total;
}

export function autoEquipDiscipleFromVaultHelper(
  ctx: GearVaultContext,
  v: VillagerEntity,
  silent = false
): number {
  const d = v.sx;
  if (!d) return 0;
  let count = 0;
  const candidates = ctx.inv
    .filter((it) => canEquipGear(d, it).ok)
    .sort((a, b) => gearScore(b, d.ln) - gearScore(a, d.ln));

  for (const cand of candidates) {
    const cur = d.eq?.[cand.slot];
    const curScore = cur ? gearScore(cur, d.ln) : 0;
    if (gearScore(cand, d.ln) > curScore) {
      const res = equipVaultItemWithAwakenHelper(ctx, v, cand.id, silent);
      if (res.ok) count++;
    }
  }
  return count;
}

export function autoAwakenAndEquipAllFromVaultHelper(
  ctx: GearVaultContext,
  targetV?: VillagerEntity,
  silent = false
): { awakened: number; equipped: number; people: number } {
  let awakened = 0;
  for (const it of ctx.inv) {
    if (it.sealed && it.slot === 'weapon') {
      const matchD =
        (targetV?.sx && (it.ln == null || targetV.sx.ln === it.ln) ? targetV.sx : undefined) ??
        ctx.disciples.find((v) => v.sx && (it.ln == null || v.sx.ln === it.ln))?.sx ??
        ({ ln: hasLineage(it.ln) ? it.ln : 0 } as DiscipleData);
      awakenSealedWeapon(it, matchD, ctx.sectPower);
      awakened++;
    }
  }

  let equipped = 0;
  let people = 0;
  const targets = targetV ? [targetV] : ctx.disciples;
  for (const v of targets) {
    const n = autoEquipDiscipleFromVaultHelper(ctx, v, silent);
    if (n > 0) {
      equipped += n;
      people++;
    }
  }
  if ((awakened > 0 || equipped > 0) && !silent) {
    ctx.onUiSync();
  }
  return { awakened, equipped, people };
}

export function getWeakerPullItemIdsHelper(ctx: GearVaultContext, itemIds: string[]): string[] {
  const idSet = new Set(itemIds);
  const out: string[] = [];
  for (const it of ctx.inv) {
    if (!idSet.has(it.id)) continue;
    const betterDiscipleExists = ctx.disciples.some((v) => {
      const d = v.sx;
      if (!d || !canEquipGear(d, it).ok) return false;
      const cur = d.eq?.[it.slot];
      return gearScore(it, d.ln) > (cur ? gearScore(cur, d.ln) : 0);
    });
    if (!betterDiscipleExists) {
      out.push(it.id);
    }
  }
  return out;
}

export function getWeakerVaultItemIdsHelper(ctx: GearVaultContext, slot?: GearSlot): string[] {
  const ids = slot ? ctx.inv.filter((it) => it.slot === slot).map((it) => it.id) : ctx.inv.map((it) => it.id);
  return getWeakerPullItemIdsHelper(ctx, ids);
}

export function salvageWeakerVaultHelper(
  ctx: GearVaultContext,
  slot?: GearSlot
): { count: number; total: number } {
  const weakerIds = getWeakerVaultItemIdsHelper(ctx, slot);
  if (!weakerIds.length) return { count: 0, total: 0 };
  return salvageVaultItemsByIdsHelper(ctx, weakerIds);
}
