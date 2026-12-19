import type * as THREE from 'three';

export interface TileCoord {
  i: number;
  j: number;
  x: number;
  z: number;
  isTrainZone?: boolean;
  props?: THREE.Group;
  root?: THREE.Group;
}

export interface GhostPosFields {
  ghost?: number;
  ghostDur?: number;
  ghostH?: number;
  ghostExt?: number;
  windT?: number;
  stk?: number;
  ghostVoidLeap?: number;
  ghostLandX?: number | null;
  ghostLandZ?: number | null;
  landT?: number;
  anc?: { x: number; z: number } | null;
  anT?: number;
  anDetour?: number;
  progT?: number;
  bestTargetD?: number | null;
  lp?: { x: number; z: number } | null;
  st?: number;
  idle?: number;
  wpKey?: string;
  ss?: number;
  sdx?: number;
  sdz?: number;
}

export type GhostPoint = { x: number; z: number } & GhostPosFields;
export type GhostVector3 = THREE.Vector3 & GhostPosFields;

export interface BedSlotMeta {
  lx: number;
  lz: number;
  pillowLz: number;
  footInnerLz?: number;
  topY: number;
  entryLx: number;
  entryLz: number;
  bedYawLocal: number;
}

export interface BuildingEntry {
  i: number;
  j: number;
  t: number;
  l: number;
  x: number;
  z: number;
  m: THREE.Group;
  in?: THREE.Group;
  bar?: THREE.Mesh;
  mh: number;
  hp: number;
  pop: number;
  hit?: number;
  dead?: number;
  ripe?: number;
  node?: ResourceNode;
  xg?: THREE.Group;
  xo?: number;
  ownerName?: string;
  houseLn?: number;
  tendW?: number;
}

export interface ResourceNode {
  x: number;
  z: number;
  t: number; // 0: wood, 1: stone, 2: food, 3: dirt, 4: water
  m: THREE.Object3D;
  hp: number;
  re: number;
  rt?: number;
  hit: number;
  fa?: number;
  b?: BuildingEntry;
  xg?: THREE.Object3D;
  xo?: number;
  workW?: number;
  workMax?: number;
}

export type GearSlot = 'weapon' | 'helm' | 'armor' | 'boots' | 'bracelet';

export type ForgeMold = 'all' | GearSlot;

export interface ForgeAltarState {
  pity: number;
  mold: ForgeMold;
  lineageFocus: number | null;
}

export type WeaponCategory =
  | 'blade'
  | 'heavy'
  | 'brawl'
  | 'shooter'
  | 'arcane'
  | 'talisman'
  | 'mech';

export type WeaponAnimGroup =
  | 'sword'
  | 'shield'
  | 'hammer'
  | 'gauntlet'
  | 'staff'
  | 'wand'
  | 'alchemy'
  | 'bow'
  | 'launcher'
  | 'bot';

export type SealTier = 'normal' | 'essence' | 'pity';

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  rarity: 0 | 1 | 2 | 3; // 0: common, 1: spirit, 2: precious, 3: immortal
  ln?: number; // 0..11 weapon origin lineage (equipped permissions depend on WeaponCategory)
  category?: WeaponCategory; // weapon category: blade, heavy, brawl, shooter, arcane, talisman, mech
  lv: number; // power tier based on sect stage / world tier when rolled
  stats: number[]; // [hp, atk, def, spd, qi]
  icon: string;
  style?: string; // 3D model & weapon family key (e.g. 'hammer_thor', 'shield_captain')
  fxColor?: number; // optional custom combat FX hex color
  personal?: boolean; // bound Lv.1 Common starter slot (cannot be unequipped/salvaged)
  sealed?: boolean; // true until equipped to a disciple to awaken its true rarity
  sealTier?: SealTier; // forge seal quality influencing awakening rarity roll
}

export interface EquipAwakenResult {
  ok: boolean;
  wasSealed: boolean;
  sealTier?: SealTier;
  item?: GearItem;
  prevWeapon?: GearItem;
  prevScore?: number;
}

export type SkillSlotKey = 'passive' | 's1' | 's2' | 'ult';

export type SkillScalingPrimary = 'hp' | 'atk' | 'hybrid';

export interface LineageSkillScaling {
  primary: SkillScalingPrimary;
  badge: string;
  shortBadge: string;
  label: string;
  formulaText: string;
  weights: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    qi: number;
  };
}

export interface LineageSkillDef {
  slot: SkillSlotKey;
  badge: string;
  name: string;
  icon: string;
  unlockLv: number;
  cd: number;
  mul: number;
  hits?: number;
  maxTargets?: number;
  critBonus?: number;
  guaranteeCrit?: boolean;
  bossMul?: number;
  soloBossBoostPct?: number;
  armorPenPct?: number;
  armorBreakPct?: number;
  armorBreakSec?: number;
  vulnPct?: number;
  vulnSec?: number;
  weakenPct?: number;
  weakenSec?: number;
  stunSec?: number;
  dotKind?: 'burn' | 'bleed' | 'poison';
  dotPct?: number;
  dotSec?: number;
  selfHealPct?: number;
  teamHealPct?: number;
  lifestealPct?: number;
  regenPct?: number;
  regenSec?: number;
  teamRegen?: boolean;
  shieldSec?: number;
  teamShield?: boolean;
  teamAtkBuffSec?: number;
  hastePct?: number;
  hasteSec?: number;
  teamHaste?: boolean;
  dodgeBonusPct?: number;
  dodgeBonusSec?: number;
  blinkBehind?: boolean;
  stealthSec?: number;
  reflectPct?: number;
  reflectSec?: number;
  executeBonusPct?: number;
  berserkScalePct?: number;
  berserkImmuneSec?: number;
  markKind?: 'shadow' | 'sword' | 'tact';
  markSec?: number;
  detonateMul?: number;
  cdRefundOnCritPct?: number;
  cdRefundAllPct?: number;
  turretOverdriveSec?: number;
  transformSec?: number;
  transformScale?: number;
  dashThrough?: boolean;
  zoneKind?: 'fire_pool' | 'storm_field' | 'seal_bell' | 'herb_mist';
  zoneSec?: number;
  zoneRadius?: number;
  summonKind?: 'turret' | 'drone' | 'swords';
  summonSec?: number;
  counterShockwave?: boolean;
  tauntPull?: boolean;
  backstepBarrage?: boolean;
  moveId: number;
  desc: string;
}

export interface DiscipleCombatStats {
  dmg: number;
  taken: number;
  heal: number;
  combatSec?: number;
}

export interface DiscipleRoutineDest {
  x: number;
  z: number;
  k: string;
  a?: number;
  pk?: boolean;
  hubX?: number;
  hubZ?: number;
  p?: VillagerEntity;
  trainB?: BuildingEntry;
  bedB?: BuildingEntry;
  bedIdx?: number;
  entryX?: number;
  entryZ?: number;
  bedX?: number;
  bedZ?: number;
  bedYaw?: number;
  bedY?: number;
}

export interface AvatarLeapState {
  t: number;
  x0: number;
  z0: number;
  y0: number;
  du: number;
  s2: number;
}

export interface BuildJobState {
  x: number;
  z: number;
  c: [number, number];
  ht?: number;
  t?: number;
  lv?: number;
  title?: string;
  upgrade?: boolean;
  savedW?: number;
  pay?: () => void;
  fn: () => void;
  rb?: { i: number; j: number; t: number };
}

export interface VillagerTaskState {
  n?: ResourceNode;
  drop?: number;
  dropT?: number;
  dropSpan?: number;
  dropKind?: number;
  dropDone?: boolean;
  px?: number;
  pz?: number;
  q?: { x: number; z: number; a?: number } | null;
}

export interface VillagerCarryState {
  t: number;
  y?: number;
  q?: number;
  m: THREE.Object3D | null;
}

export interface VillagerBreakState {
  k: string;
  x: number;
  z: number;
  t: number;
  d: number;
  to: number;
  o: number;
  at?: number;
  yaw?: number;
  _zPop?: number;
  ls?: number;
  lt?: number;
  p?: VillagerEntity;
  hubX?: number;
  hubZ?: number;
  entryX?: number;
  entryZ?: number;
  bedX?: number;
  bedZ?: number;
  bedYaw?: number;
  bedY?: number;
  bedB?: BuildingEntry;
  bedIdx?: number;
  entered?: boolean;
}

export interface VillagerSpotAction {
  x: number;
  z: number;
  bx?: number;
  bz?: number;
  a?: number;
  t: number;
  to: number;
  sl: number;
  td: number;
  n?: number;
}

export interface VillagerFeedState {
  ph: number;
  t: number;
  w: number;
  walkT?: number;
  q?: { x: number; z: number } | null;
  rerouted?: boolean;
  b?: number;
  m?: THREE.Object3D | null;
}

export interface VillagerPoseCache {
  a0: number;
  a1: number;
  az0: number;
  az1: number;
  ay0: number;
  ay1: number;
  ea0?: number;
  ea1?: number;
  toolRoll?: number;
  tw: number;
  ln: number;
  by: number;
  rz: number;
  lz0: number;
  lz1: number;
  hop: number;
  sitL: number;
  wb: number;
  sw: number;
}

export interface DiscipleData {
  name?: string;
  lv: number;
  ex: number;
  t: number; // tier 0..4
  r?: 0 | 1 | 2 | 3; // talent grade: 0 common, 1 spirit, 2 precious, 3 immortal
  ln: number; // -1 unawakened, 0..11 professions (5 = steward)
  s: number[]; // [maxHp, atk, def, spd, qi]
  hp: number;
  st: 'home' | 'heal' | 'raid' | 'tower' | 'abyss';
  isl: number;
  g?: number; // gender 0: male, 1: female
  eq?: Partial<Record<GearSlot, GearItem>>;
  ko?: number | { ph: number; t: number; rc?: number; rs?: VillagerEntity | null; rp?: number; wv?: number; i?: number; tx?: number; tz?: number; rx?: number; rz?: number; ryaw?: number; enterX?: number; enterZ?: number; swallowFx?: boolean };
  out?: number;
  rt?: { ph: number; t: number; w: number; cam: number; dst?: DiscipleRoutineDest | null; workT?: number; workMode?: 'work' | 'train' } | null;
  bf?: { k: number; cam?: number } | null;
  jb?: number;
  mo?: number;
  fm?: number;
  ms?: number;
  dao?: { t: number } | null;
  as?: { ph: number; t: number; w: number; ex: number; ez: number; a: number; hx: number; hz: number; d?: number } | null;
  wStats?: WorkerStats;
  cStats?: DiscipleCombatStats;
  stamina?: number;
  maxStamina?: number;
  tired?: boolean;
  manualRest?: boolean;
  house?: DiscipleHouseInfo | null;
  houseUp?: DiscipleHouseUpgradeState | null;
  onboard?: DiscipleOnboardState | null;
  ceremony?: DiscipleCeremonyState | null;
  quest?: DisciplePersonalQuest | null;
  look?: DiscipleLook;
}

export interface DiscipleLook {
  skinIdx: number;
  hairStyle: number;
  hairColorIdx: number;
  eyeColorIdx: number;
  browStyle: number;
  faceStyle: number;
  faceMark: number;
  heightCm: number;
  weightKg: number;
  heightScale: number;
  buildScale: number;
  bustScale?: number;
}

export type DiscipleQuestKind =
  | 'wood'
  | 'stone'
  | 'herb'
  | 'water'
  | 'kill'
  | 'boss';

export interface DisciplePersonalQuest {
  kind: DiscipleQuestKind;
  title: string;
  icon: string;
  cur: number;
  target: number;
  islandIdx?: number;
  rewardGems?: number;
  rerolled?: boolean;
  ver?: number;
}

export interface DiscipleCeremonyState {
  key: string;
  mode: 'awaken' | 'switch';
  targetLn: number;
  oldLn: number;
  remSec: number;
  totalSec: number;
  phase: 'walk' | 'ritual';
  walkT?: number;
  milestone?: number;
  fxT?: number;
  stashedWeaponName?: string;
}

export interface DiscipleHouseInfo {
  i: number;
  j: number;
  built: boolean;
  ln?: number;
  lv?: number;
}

export interface DiscipleHouseUpgradeState {
  targetLv: number;
  step: 'gather' | 'build';
  sub?: number;
  t?: number;
  ex?: number;
  ez?: number;
  gw?: number;
  gn?: number;
  gswp?: number;
  bw?: number;
  bn?: number;
  bswp?: number;
  ht?: number;
}

export interface DiscipleOnboardState {
  step: 'greet' | 'explore' | 'gather' | 'house' | 'done';
  sub?: number;
  t?: number;
  ex?: number;
  ez?: number;
  pts?: [number, number][];
  hi?: number;
  hj?: number;
  ht?: number;
  bw?: number;
  bn?: number;
  bswp?: number;
  gWood?: number;
  gStone?: number;
  gw?: number;
  gn?: number;
  gswp?: number;
  popDone?: boolean;
}

export interface EquippedSlotVisual {
  rarity: number;
  fxColor?: number;
}

export interface AvatarRig {
  g: number;
  w: number;
  a: number;
  plus: number;
  ln?: number;
  look?: DiscipleLook;
  wStyle?: string;
  wFxColor?: number;
  charSkinId?: string;
  skinKey?: string;
  eqHelm?: EquippedSlotVisual;
  eqArmor?: EquippedSlotVisual;
  eqBoots?: EquippedSlotVisual;
  eqBracelet?: EquippedSlotVisual;
  eqVis?: string;
  master?: number;
  grp: THREE.Group;
  body?: THREE.Group;
  leg: THREE.Group[];
  arm: THREE.Group[];
  forearm?: THREE.Group[];
  sw?: THREE.Group;
  swL?: THREE.Group;
  cp?: THREE.Group;
  carryGrp?: THREE.Group;
  carryKey?: string;
  ring?: THREE.Mesh | null;
  bar?: THREE.Mesh;
  blob?: THREE.Mesh;
  hp: number;
  tl?: THREE.Group;
  tur?: THREE.Group;
  turRecoil?: number;
  lod?: THREE.Group;
  lp?: AvatarLeapState | null;
  lpCoilT?: number;
  lpWindCd?: number;
  ed?: { x: number; z: number } | null;
  ld?: number;
  mvg?: boolean;
  landT?: number;
  wt?: number;
  cd?: number;
  swt?: number;
  swD?: number;
  ch?: number[];
  ci?: number;
  combo?: number;
  drawn?: number;
  pz?: number[];
  cpk?: number;
  flankA?: number;
  readyT?: number;
  comboPause?: number;
  needReady?: number;
  lastTarget?: THREE.Object3D | null;
  pendingSkill?: LineageSkillDef | null;
  pendingSkillIdx?: number;
  pendingSkillSlot?: SkillSlotKey | null;
  isSkill?: boolean;
  chg?: number;
  pendingCharge?: boolean;
  chargeHold?: boolean;
  chargeT?: number;
  chargeDur?: number;
  chargeFxCd?: number;
  chargeSeq?: { choreo: string; moveId: number; durMul: number; dmgRatio: number; hop?: boolean }[] | null;
  chargeStepIdx?: number;
  fa?: number | null;
  sh?: number;
  rvx?: number;
  rvz?: number;
  rwb?: number;
  rph?: number;
  jumpT?: number;
  jumpDur?: number;
  jumpH?: number;
  jumpType?: 'leap' | 'dodge' | 'slam';
  strafeDir?: number;
  strafeT?: number;
  jumpCd?: number;
  hurtT?: number;
  towerWt?: number;
  postCombatPauseT?: number;
  guardT?: number;
  guardDur?: number;
  guardCd?: number;
  guardCdMax?: number;
  guardDeflectT?: number;
  guardFxCd?: number;
  dodgeT?: number;
  dodgeDur?: number;
  dodgeDir?: number;
  dodgeLatX?: number;
  dodgeLatZ?: number;
  sectWorkKind?: 'job' | 'farm' | 'node' | 'tend' | 'proc' | 'deliver' | null;
  sectWorkTool?: string;
  sectWorkNodeType?: number;
  sectWorkActive?: boolean;
  sectWorkPct?: number;
  sectWorkRemSec?: number;
  sectWorkLabel?: string;
  sectWorkColor?: string;
  sectWorkSwingBase?: number;
  sectWorkSwingGain?: number;
  sectWorkMax?: number;
  sectWorkCur?: number;
  sectWorkPhase?: number;
  sectWorkBeatN?: number;
  sectWorkTargetKey?: string;
  sectWorkShiftW?: number;
  sectDropDone?: boolean;
  sectCombatHoldT?: number;
  hulkVisualMul?: number;
  hulkTintActive?: boolean;
  stealthTintActive?: boolean;
  berserkTintLevel?: 0 | 1 | 2;
  reflectTintActive?: boolean;
  lungeDone?: boolean;
  phaseSpec?: {
    hitAt: number;
    activeEndAt: number;
    lungeSpeed: number;
    hitstopFrames: number;
    shakeAmt: number;
  } | null;
}

export type WorkerSpecialtyId = 'novice' | 'farm' | 'build' | 'wood' | 'mine';

export interface WorkerStats {
  gatherSpd: number;
  buildSpd: number;
  moveSpd: number;
  endurance: number;
  yieldBonus: number;
  baseGatherSpd?: number;
  baseBuildSpd?: number;
  baseMoveSpd?: number;
  baseEndurance?: number;
  baseYield?: number;
  trainGather?: number;
  trainBuild?: number;
  trainMove?: number;
  trainEndurance?: number;
  trainYield?: number;
  // Practice-driven proficiency EXP per activity domain
  expFarm?: number;
  expBuild?: number;
  expWood?: number;
  expMine?: number;
  specialty?: WorkerSpecialtyId;
  specialtyLv?: number;
  traitIdx?: number;
  trait: string;
  traitIcon: string;
  traitDesc: string;
  trips: number;
  gathered: number;
  built: number;
}

export type VillagerGender = 'm' | 'f';
export type VillagerAgeGroup = 'elder' | 'adult' | 'youth';
export type VillagerPrefix = 'ลุง' | 'ป้า' | 'นาย' | 'นาง' | 'อ้าย' | 'น้อง';

export interface VillagerProfile {
  gender: VillagerGender;
  age: VillagerAgeGroup;
  prefix: VillagerPrefix;
  hairStyle: number;
  hairColorIdx: number;
  skinIdx: number;
  clothIdx: number;
  pantsIdx: number;
  hatColorIdx: number;
  hasApron: boolean;
  hasBeard: boolean;
  hasSkirt: boolean;
  eyeColorIdx?: number;
  heightCm?: number;
  weightKg?: number;
  heightScale?: number;
  buildScale?: number;
  bustScale?: number;
}

export interface WorkerSaveData {
  idx: number;
  name?: string;
  profile?: VillagerProfile;
  stamina?: number;
  maxStamina?: number;
  tired?: boolean;
  manualRest?: boolean;
  wStats?: WorkerStats;
  // Legacy optional field kept only for graceful old-save migration
  role?: number;
}

export interface VillagerEntity {
  m: THREE.Group;
  tx: number;
  tz: number;
  job: BuildJobState | null;
  w: number;
  n: number;
  ph: number;
  wk: number;
  name?: string;
  profile?: VillagerProfile;
  stamina?: number;
  maxStamina?: number;
  tired?: boolean;
  manualRest?: boolean;
  wStats?: WorkerStats;
  sx?: DiscipleData;
  tr?: {
    ln: number;
    b: BuildingEntry;
    tx: number;
    tz: number;
    t: number;
    cd: number;
    swt: number;
    swD: number;
    cb: number;
    ch?: number[];
    ci: number;
    dr: number;
    pz?: number[];
    readyT?: number;
    comboPause?: number;
    pendingSkill?: LineageSkillDef | null;
    jumpT?: number;
    jumpDur?: number;
    jumpH?: number;
    landT?: number;
    hopCd?: number;
    stepPhase?: number;
    chg?: number;
    pendingCharge?: boolean;
    chargeHold?: boolean;
    chargeT?: number;
    chargeDur?: number;
    chargeFxCd?: number;
    chargeSeq?: { choreo: string; moveId: number; durMul: number; dmgRatio: number; hop?: boolean }[] | null;
    chargeStepIdx?: number;
    walkT?: number;
  } | null;
  atkMove?: { name: string; t: number; hv?: boolean; skillSlot?: SkillSlotKey; isCharged?: boolean; isCharging?: boolean } | null;
  skCds?: [number, number, number];
  shieldT?: number;
  teamAtkBuffT?: number;
  hasteT?: number;
  hastePct?: number;
  regenT?: number;
  regenPerSec?: number;
  dodgeBuffT?: number;
  dodgeBuffPct?: number;
  stealthT?: number;
  reflectT?: number;
  reflectPct?: number;
  berserkImmuneT?: number;
  turretOverdriveT?: number;
  turretFireCd?: number;
  combatStacks?: number;
  hulkFormT?: number;
  hulkScale?: number;
  guardT?: number;
  guardDur?: number;
  guardCd?: number;
  guardCdMax?: number;
  av2?: AvatarRig;
  ob?: THREE.Object3D | null;
  au_?: THREE.Group | null;
  hold?: number;
  drop?: number;
  bal?: THREE.Object3D | null;
  task?: VillagerTaskState | null;
  carry?: VillagerCarryState | null;
  rest?: number;
  look?: number;
  lk?: { x: number; z: number } | null;
  st?: number;
  jt?: number;
  br?: VillagerBreakState | null;
  pk?: VillagerSpotAction | null;
  zt?: { x: number; z: number } | null;
  zp?: { a0: number; a1: number; ln: number; az0?: number; az1?: number; ay0?: number; ay1?: number; ea0?: number; ea1?: number; toolRoll?: number; tw?: number; by?: number; sitL?: number; lz0?: number; lz1?: number } | null;
  ceremonyStill?: boolean;
  ceremonyFloatY?: number;
  daoFloatY?: number;
  ceremonyFinish?: {
    t: number;
    du: number;
    col: number;
    baseYaw: number;
    x: number;
    z: number;
    startFloatY: number;
    fxStage?: number;
    sparkStep?: number;
  } | null;
  zc?: number;
  fe?: VillagerFeedState | null;
  ch?: number[] | null;
  cD?: number;
  cs?: number;
  fT?: number;
  brT?: number;
  landT?: number;
  pkT?: number;
  tea?: number;
  rp?: number;
  _c?: boolean;
  rn?: number;
  rq?: number;
  hb?: number;
  hc?: number;
  sh?: number;
  fa?: number | null;
  _mv?: boolean;
  av?: number;
  mg?: number;
  wb?: number;
  wph?: number;
  vs_?: number;
  swp?: number;
  sc?: THREE.Group | null;
  sk?: string;
  bl?: number;
  ps?: VillagerPoseCache | null;
  kr?: THREE.Group | null;
  raidWarp?: { isl: number; t: number; du: number; rx?: number; rz?: number; ryaw?: number; enterX?: number; enterZ?: number; popSent?: boolean; enterPopSent?: boolean; swallowFx?: boolean } | null;
  retWarp?: { isl: number; t: number; du: number; destSt: 'home' | 'heal'; rx?: number; rz?: number; ryaw?: number; enterX?: number; enterZ?: number; popSent?: boolean; enterPopSent?: boolean; swallowFx?: boolean } | null;
  lastCombatAt?: number;
  postCombatPauseT?: number;
  riftExit?: { t: number; du: number; sx: number; sz: number; ex: number; ez: number; ey?: number; isl?: number; yaw: number; col: number; destSt: 'home' | 'heal' | 'raid'; popLabel?: string; healBx?: number; healBz?: number; sleepBedB?: BuildingEntry | null; sleepBedIdx?: number; landed?: boolean } | null;
  dg?: THREE.Group | null;
  ds?: THREE.Group | null;
  db?: THREE.Mesh | null;
  dorb?: THREE.Mesh | null;
  rsT?: { x: number; z: number; k: number } | null;
  rsp?: number;
  lw?: number;
  pbT?: number;
  _workTool?: string;
  _lastGatherTool?: string;
  _rc?: number;
  _approachT?: number;
  _approachD?: number;
  vx?: number;
  vz?: number;
  _arrived?: boolean;
  hSc?: THREE.Group | null;
  bedExit?: {
    x: number;
    z: number;
    b: BuildingEntry;
    t: number;
    wakeT?: number;
    wakeDur?: number;
    bedY?: number;
    bedYaw?: number;
  } | null;
  _personalBuild?: 'walk' | 'work' | null;
  _personalGather?: 'wood' | 'stone' | null;
  _personalGatherBack?: 'x' | 'p' | null;
  towerOnSect?: boolean;
  towerWalk?: {
    x: number;
    z: number;
    slotIdx: number;
    t: number;
    showBoth: boolean;
  } | null;
  towerJumpRet?: {
    t: number;
    du: number;
    delay: number;
    sx: number;
    sy: number;
    sz: number;
    ex: number;
    ey: number;
    ez: number;
    yaw: number;
    destSt: 'home' | 'heal';
    pz?: number[];
    tookOff?: boolean;
    landed?: boolean;
    phase?: 'walk' | 'coil' | 'jump';
    walkSx?: number;
    walkSy?: number;
    walkSz?: number;
    walkT?: number;
    walkDu?: number;
    walkYaw?: number;
    walkPhase?: number;
    coilT?: number;
    windCd?: number;
    startAirOffset?: number;
    arcH?: number;
  } | null;
  towerJumpIn?: {
    t: number;
    du: number;
    sx: number;
    sy: number;
    sz: number;
    tx: number;
    ty: number;
    tz: number;
    yaw: number;
    slotIdx?: number;
    pz?: number[];
    tookOff?: boolean;
    landed?: boolean;
    phase?: 'walk' | 'coil' | 'jump';
    walkSx?: number;
    walkSy?: number;
    walkSz?: number;
    walkT?: number;
    walkDu?: number;
    walkYaw?: number;
    walkPhase?: number;
    coilT?: number;
    windCd?: number;
  } | null;
  proc?: {
    slotIdx: number;
    x: number;
    z: number;
    bx: number;
    bz: number;
    a: number;
    swp?: number;
    n?: number;
  } | null;
}

export interface IslandZone {
  lr: string;
  n: string;
  p: number[];
  req: number;
  hp: number;
  atk: number;
  mhp: number;
  matk: number;
  gv: number;
  ess: number;
  co: number;
  u: number;
  c: number;
}

export type RecruitFocus = 'any' | 'atk' | 'tank' | 'spd';

export interface RecruitCandidate {
  id: string;
  d: DiscipleData;
  locked: boolean;
  hired: boolean;
  premium?: boolean;
}

export interface RecruitBoardState {
  pool: RecruitCandidate[];
  freePicks: number;
  pity: number;
  focus: RecruitFocus;
}

export interface PendingRecruitEntry {
  remSec: number;
  disciple?: DiscipleData;
}

export type EndlessTowerBlessingId =
  | 'fury'
  | 'aegis'
  | 'swift'
  | 'crit'
  | 'vitality'
  | 'bossSlayer';

export interface EndlessTowerState {
  bestFloor: number;
  totalClears: number;
  squadIndices: number[];
  autoClimb: boolean;
  manualSquad?: boolean;
  currentFloor?: number;
}

export interface SectMissionEntry {
  id: string;
  slot: number;
  kind:
    | 'gather'
    | 'build'
    | 'slay'
    | 'boss'
    | 'tower'
    | 'pill'
    | 'recruit'
    | 'farm'
    | 'exp';
  title: string;
  desc: string;
  icon: string;
  cur: number;
  target: number;
  rewardExp: number;
  rewardGems: number;
  rewardEs?: number;
  claimedCount?: number;
}

export interface SectStatsCounters {
  gathered: number;
  farmed: number;
  built: number;
  slain: number;
  bosses: number;
  towerClears: number;
  recruited: number;
  pilled: number;
  awakened: number;
  expanded: number;
}

export interface SectDailyQuestEntry {
  id: string;
  slot: number;
  kind: 'gather' | 'farm' | 'build' | 'slay' | 'boss' | 'tower' | 'pill' | 'exp';
  title: string;
  desc: string;
  icon: string;
  cur: number;
  target: number;
  rewardExp: number;
  rewardGems: number;
  rewardEs?: number;
  claimed?: boolean;
  difficultyLabel?: string;
}

export type SectQuestPeriod = 'daily' | 'weekly' | 'monthly';

export interface SectDailyState {
  dayKey: string;
  dailyLv: number;
  quests: SectDailyQuestEntry[];
  bonusClaimed: boolean;
}

export interface SectPeriodQuestState {
  periodKey: string;
  questLv: number;
  quests: SectDailyQuestEntry[];
  bonusClaimed: boolean;
}

export interface SectLevelState {
  lv: number;
  exp: number;
  questVer?: number;
  claimedLevels: number[];
  claimedMilestones: Record<string, number>;
  commissions: SectMissionEntry[];
  completedCommissions: number;
  counters: SectStatsCounters;
  daily?: SectDailyState;
  weekly?: SectPeriodQuestState;
  monthly?: SectPeriodQuestState;
}

export interface SectState {
  es: number;
  pol: number;
  un: number;
  m: number[];
  au: number[];
  dis: (DiscipleData | null)[];
  sd: number[];
  k: number[];
  v3?: number;
  v4?: number;
  v5?: number;
  v6?: number;
  v7?: number;
  v8?: number;
  v9?: number;
  v10?: number;
  v11?: number;
  freeRecruitUsed?: boolean;
  raid?: number;
  rest?: number;
  need?: number;
  keep?: number;
  wt?: number;
  asc?: number;
  tomb?: number;
  bx?: number;
  mat: { b: number; h: number; d: number; bv?: number };
  bh?: number[][];
  eqInv?: GearItem[];
  buildGoal?: number | null;
  buildQueue?: number[];
  pendingRecruits?: PendingRecruitEntry[];
  recruit?: RecruitBoardState;
  forge?: ForgeAltarState;
  enhance?: SectEnhanceState;
  tower?: EndlessTowerState;
  skins?: SectSkinState;
  sectLevel?: SectLevelState;
  lineageScrolls?: number;
  lineageScrollsInitV1?: boolean;
  industry?: SectIndustryState;
  abyss?: AbyssSaveState;
}

export type AbyssPhaseId = 'dim' | 'blood' | 'void';

export type AbyssRelicId =
  | 'eclipse_blade'
  | 'obsidian_aegis'
  | 'crimson_edge'
  | 'void_harvest'
  | 'shard_resonance'
  | 'ancient_wisdom';

export type AbyssMonsterKind =
  | 'eclipse_hound'
  | 'runic_sentinel'
  | 'lantern_wraith'
  | 'ember_wyvern'
  | 'eclipse_sovereign';

export interface AbyssSaveState {
  depth: number;
  maxDepth: number;
  autoDepth: boolean;
  autoPlay?: boolean;
  autoRelic?: boolean;
  shards: number;
  totalShards: number;
  bossKills: number;
  mobKills: number;
  chestsOpened: number;
  sealsLit: number;
  relics: Record<AbyssRelicId, number>;
  squadIndices: number[];
  preferredSquadIndices?: number[];
  bestiary: Partial<Record<AbyssMonsterKind, number>>;
}

export type ShopCategoryId = 'food' | 'build' | 'utility' | 'weapon' | 'armor';
export type RawResourceKey = 'wood' | 'stone' | 'dirt' | 'water' | 'food';

export interface ProcessingRecipe {
  id: string;
  category: ShopCategoryId;
  name: string;
  icon: string;
  inputs: Partial<Record<RawResourceKey, number>>;
  durationSec: number;
  basePrice: number;
  minWarehouseLv?: number;
}

export interface ProcessingJob {
  slotIdx: number;
  recipeId: string;
  elapsedSec: number;
  totalSec: number;
  autoStarted?: boolean;
}

export interface MerchantSaleItem {
  recipeId: string;
  category: ShopCategoryId;
  name: string;
  icon: string;
  qty: number;
  unitPrice: number;
  totalCoins: number;
}

export interface MerchantVisitReceipt {
  id: string;
  merchantName: string;
  merchantTitle: string;
  atSec: number;
  items: MerchantSaleItem[];
  totalQty: number;
  totalCoins: number;
}

export interface MerchantVisitState {
  nextVisitInSec: number;
  visitIntervalSec: number;
  active: boolean;
  merchantName: string;
  merchantTitle: string;
  phase: 'idle' | 'arriving' | 'browsing' | 'leaving';
  phaseT: number;
  boughtThisVisit: boolean;
  lastReceipt?: MerchantVisitReceipt | null;
  history: MerchantVisitReceipt[];
}

export interface SectIndustryState {
  autoProcess: boolean;
  enabledCategories: Record<ShopCategoryId, boolean>;
  jobs: ProcessingJob[];
  manualQueue: string[];
  stock: Record<string, number>;
  categoryCycleIdx?: number;
  totalProcessed: number;
  totalSoldItems: number;
  totalSoldCoins: number;
  merchant: MerchantVisitState;
}

export type SkinKind = 'char';
export type SkinStatRole = 'assault' | 'bastion' | 'arcane' | 'swift' | 'vital' | 'balanced';

export interface SectSkinState {
  unlockedCharSkins: string[];
  equippedCharSkinByLineage: Record<number, string>;
}

export type EnhanceTarget = 'weapon' | 'armor';

export interface SectEnhanceState {
  weaponLv: number;
  armorLv: number;
  weaponStars: number;
  armorStars: number;
  starStones: number;
  starStonesSynced?: boolean;
  starStonesBalancedV1?: boolean;
  luckTokens: number;
  attempts?: number;
  successes?: number;
  totalCoinsSpent?: number;
}

export interface EnhanceAttemptResult {
  ok: boolean;
  reason?: 'max' | 'need_ascend' | 'coins' | 'stones';
  target: EnhanceTarget;
  success: boolean;
  isAscend?: boolean;
  prevLv: number;
  newLv: number;
  prevStars: number;
  newStars: number;
  costCoins: number;
  usedStones?: number;
  usedTokens: number;
  totalRatePct: number;
  rolledPct: number;
}

export interface SaveData {
  v: number;
  at: number;
  seed: number;
  stage: number;
  gems: number;
  wood: number;
  stone: number;
  dirt?: number;
  water?: number;
  food: number;
  tools: number;
  wave: number;
  wt: number;
  time: number;
  kills: number;
  qi: number;
  main: number;
  won: number;
  pop: number;
  sx: SectState | null;
  bl: { t: number; i: number; j: number; l: number; houseLn?: number; ownerName?: string }[];
  workers?: WorkerSaveData[];
}

export interface LineageAwakenEvent {
  key: string;
  vsIdx: number;
  eid: number;
  disciple: DiscipleData;
  lineageIdx: number;
  mode?: 'awaken' | 'switch';
  oldLn?: number;
  stashedWeaponName?: string;
}

export interface LineageCeremonySnapshot {
  key: string;
  vsIdx: number;
  eid: number;
  disciple: DiscipleData;
  name: string;
  mode: 'awaken' | 'switch';
  targetLn: number;
  oldLn: number;
  phase: 'walk' | 'ritual';
  remSec: number;
  totalSec: number;
  queueCount: number;
}
