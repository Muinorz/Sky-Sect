import { useId, useMemo, useState, type CSSProperties } from 'react';
import { FORGE_ELEMENT_MAP, GEAR_RARITY_COLOR, GEAR_SLOT_ICON } from '../game/gear';
import {
  getDisciplePortraitUrl,
  getGearRenderUrl,
  getVillagerPortraitUrl,
} from '../game/portraitStudio';
import type { DiscipleData, GearItem, GearSlot, VillagerEntity } from '../types/game';

interface CharacterPortraitProps {
  kind: 'disciple' | 'villager';
  disciple?: DiscipleData | null;
  vsIdx?: number;
  villager?: VillagerEntity | null;
  villagerIdx?: number;
  ln?: number;
  accentColor?: string;
  alt: string;
  className?: string;
}

export function CharacterPortrait({
  kind,
  disciple,
  vsIdx,
  villager,
  villagerIdx = 0,
  ln = -1,
  accentColor,
  alt,
  className = '',
}: CharacterPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const effectiveLn = disciple?.ln ?? ln;
  const eqSig = disciple?.eq
    ? ['weapon', 'helm', 'armor', 'boots', 'bracelet']
        .map((sl) => {
          const it = disciple.eq?.[sl as GearSlot];
          return it ? `${it.rarity}:${it.element ?? ''}:${it.fxColor ?? ''}:${it.style ?? ''}` : '-';
        })
        .join('|')
    : '';
  const p = villager?.profile;
  const spec = villager?.wStats?.specialty ?? 'novice';

  const portraitUrl = useMemo(() => {
    if (kind === 'villager' && villager) {
      return getVillagerPortraitUrl(villager, villagerIdx);
    }
    if (kind === 'disciple' && disciple) {
      return getDisciplePortraitUrl(disciple, vsIdx);
    }
    return null;
  }, [
    kind,
    disciple?.t,
    disciple?.ln,
    disciple?.g,
    disciple?.r,
    disciple?.name,
    eqSig,
    vsIdx,
    villager?.wk,
    villagerIdx,
    spec,
    p?.gender,
    p?.age,
    p?.hairStyle,
    p?.hairColorIdx,
    p?.skinIdx,
    p?.clothIdx,
    p?.pantsIdx,
    p?.hatColorIdx,
    p?.hasApron,
    p?.hasBeard,
    p?.hasSkirt,
  ]);

  const fallbackGlyph =
    kind === 'villager'
      ? '👷'
      : effectiveLn === 0
      ? '⚔️'
      : effectiveLn === 1
      ? '🛡️'
      : effectiveLn === 2
      ? '🔮'
      : effectiveLn === 3
      ? '🌿'
      : effectiveLn === 4
      ? '🏹'
      : '🥋';

  if (!portraitUrl || imgFailed) {
    return (
      <div
        className={`sectPortraitFallback ${className}`.trim()}
        style={accentColor ? ({ '--art-glow': accentColor } as CSSProperties) : undefined}
        aria-label={alt}
      >
        <span>{fallbackGlyph}</span>
      </div>
    );
  }

  return (
    <img
      src={portraitUrl}
      alt={alt}
      className={`sectPortraitImg ${className}`.trim()}
      onError={() => setImgFailed(true)}
    />
  );
}

interface GearArtworkProps {
  item?: GearItem | null;
  slot: GearSlot;
  ln?: number;
  alt?: string;
  className?: string;
  muted?: boolean;
}

function FallbackGearSvg({
  slot,
  style,
  ln,
  rarityColor,
  coreColor,
  uid,
}: {
  slot: GearSlot;
  style?: string;
  ln?: number;
  rarityColor: string;
  coreColor: string;
  uid: string;
}) {
  const metalId = `m_${uid}`;
  const goldId = `g_${uid}`;
  const coreId = `c_${uid}`;

  const visualType = (() => {
    if (slot === 'weapon') {
      if (style === 'hammer_thor' || style === 'axe_titan' || style === 'halberd_sky') return 'hammer';
      if (style === 'gauntlet_iron' || style === 'gauntlet_nano') return 'gauntlet';
      if (style === 'chakram_star') return 'bracelet';
      if (style === 'bow_runic' || style === 'crossbow_dragon' || (!style && ln === 4)) return 'bow';
      if (style === 'shield_captain') return 'shield_star';
      if (style === 'shield_xianxia' || (!style && ln === 1)) return 'shield_dragon';
      if (
        style === 'staff_lotus' ||
        style === 'scepter_loki' ||
        style === 'wand_elder' ||
        style === 'wand_life' ||
        style === 'gourd_jade' ||
        style === 'fan_phoenix' ||
        style === 'trident_abyss' ||
        style === 'censer_lotus' ||
        style === 'bell_spirit' ||
        style === 'scroll_alchemy' ||
        style === 'compass_bagua' ||
        (!style && (ln === 2 || ln === 3))
      ) {
        return 'staff';
      }
      return 'sword';
    }
    return slot;
  })();

  return (
    <svg viewBox="0 0 64 64" className="gearArtSvg" aria-hidden="true">
      <defs>
        <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d7e1ec" />
          <stop offset="50%" stopColor="#728091" />
          <stop offset="100%" stopColor="#353f4b" />
        </linearGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff0b3" />
          <stop offset="50%" stopColor="#d9a441" />
          <stop offset="100%" stopColor="#7d5214" />
        </linearGradient>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor={coreColor} />
          <stop offset="100%" stopColor={rarityColor} stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill={coreColor} fillOpacity="0.14" />
      {visualType === 'sword' && (
        <g transform="rotate(35 32 32)">
          <polygon points="32,7 36,15 35,43 29,43 28,15" fill={`url(#${metalId})`} stroke="#eef6ff" strokeWidth="1" />
          <rect x="21" y="42" width="22" height="4" rx="2" fill={`url(#${goldId})`} />
          <rect x="30" y="46" width="4" height="10" rx="1.5" fill="#5e3418" />
        </g>
      )}
      {visualType === 'staff' && (
        <g transform="rotate(28 32 32)">
          <rect x="30" y="20" width="4" height="36" rx="2" fill={`url(#${goldId})`} />
          <circle cx="32" cy="17" r="7" fill={`url(#${coreId})`} stroke={`url(#${goldId})`} strokeWidth="2" />
        </g>
      )}
      {visualType === 'shield_dragon' && (
        <path d="M15 15 L32 10 L49 15 L46 37 C44 45 38 51 32 55 C26 51 20 45 18 37 Z" fill={`url(#${metalId})`} stroke={`url(#${goldId})`} strokeWidth="3" />
      )}
      {visualType === 'shield_star' && (
        <g>
          <circle cx="32" cy="32" r="21" fill="#b72028" stroke="#e4edf6" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="14" fill="#e6edf5" />
          <circle cx="32" cy="32" r="8" fill="#1b4ca6" />
        </g>
      )}
      {visualType === 'hammer' && (
        <g transform="rotate(-32 32 32)">
          <rect x="29" y="28" width="6" height="27" rx="2" fill="#6b4020" />
          <rect x="14" y="13" width="36" height="18" rx="3" fill={`url(#${metalId})`} stroke={`url(#${goldId})`} strokeWidth="2" />
        </g>
      )}
      {visualType === 'gauntlet' && (
        <path d="M21 52 L23 34 L18 24 L23 15 L33 12 L46 17 L44 34 L42 52 Z" fill={`url(#${goldId})`} stroke="#ffe69c" strokeWidth="1.5" />
      )}
      {visualType === 'bow' && (
        <g>
          <path d="M20 11 C40 16 46 27 46 32 C46 37 40 48 20 53" fill="none" stroke={`url(#${goldId})`} strokeWidth="4" strokeLinecap="round" />
          <line x1="20" y1="12" x2="20" y2="52" stroke="#d8f4ff" strokeWidth="1.3" />
          <line x1="16" y1="32" x2="50" y2="32" stroke={`url(#${coreId})`} strokeWidth="2.4" />
        </g>
      )}
      {visualType === 'helm' && (
        <path d="M15 39 C15 22 22 14 32 14 C42 14 49 22 49 39 L52 47 L42 47 L40 37 L24 37 L22 47 L12 47 Z" fill={`url(#${metalId})`} stroke={`url(#${goldId})`} strokeWidth="2.2" />
      )}
      {visualType === 'armor' && (
        <path d="M18 14 L26 11 L32 16 L38 11 L46 14 L53 24 L46 30 L44 52 L20 52 L18 30 L11 24 Z" fill={`url(#${metalId})`} stroke={`url(#${goldId})`} strokeWidth="2.2" />
      )}
      {visualType === 'boots' && (
        <path d="M21 15 L36 15 L35 37 L49 41 C52 42 53 46 52 50 L18 50 L19 37 Z" fill={`url(#${metalId})`} stroke={`url(#${goldId})`} strokeWidth="2.2" />
      )}
      {visualType === 'bracelet' && (
        <g>
          <ellipse cx="32" cy="34" rx="18" ry="14" fill="none" stroke={`url(#${goldId})`} strokeWidth="6" />
          <circle cx="32" cy="20" r="6" fill={`url(#${coreId})`} stroke={`url(#${goldId})`} strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
}

export function GearArtwork({
  item,
  slot,
  ln,
  alt,
  className = '',
  muted = false,
}: GearArtworkProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const effectiveLn = item?.ln ?? ln;
  const rarityColor = item ? GEAR_RARITY_COLOR[item.rarity] : '#8b6a38';
  const elDef = item?.element ? FORGE_ELEMENT_MAP[item.element] : undefined;
  const coreColor =
    elDef?.primary ??
    (item?.fxColor != null ? `#${item.fxColor.toString(16).padStart(6, '0')}` : rarityColor);

  const gearUrl = useMemo(
    () =>
      getGearRenderUrl({
        slot,
        style: item?.style,
        ln: effectiveLn,
        rarity: item?.rarity ?? 0,
        element: item?.element,
        fxColor: item?.fxColor,
      }),
    [slot, item?.style, effectiveLn, item?.rarity, item?.element, item?.fxColor]
  );

  return (
    <div
      className={`gearArtFrame${muted ? ' isMuted' : ''}${
        item?.sealed ? ' isSealed' : ''
      }${item ? ` rarity-${item.rarity}` : ''} ${className}`.trim()}
      style={{ '--rar-color': rarityColor } as CSSProperties}
    >
      {gearUrl && !imgFailed ? (
        <img
          src={gearUrl}
          alt={alt ?? item?.name ?? GEAR_SLOT_ICON[slot]}
          className="gearArtImg"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <FallbackGearSvg
          slot={slot}
          style={item?.style}
          ln={effectiveLn}
          rarityColor={rarityColor}
          coreColor={coreColor}
          uid={uid}
        />
      )}
      {elDef && (
        <span
          className="gearArtElDot"
          style={{ background: elDef.primary }}
          title={`ธาตุ${elDef.name}`}
        />
      )}
    </div>
  );
}
