import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { discipleLookKey } from '../game/appearance';
import { FORGE_ELEMENT_MAP, GEAR_RARITY_COLOR, GEAR_SLOT_ICON } from '../game/gear';
import {
  getActivePortraitSkins,
  getDiscipleFullBodyUrl,
  getDisciplePortraitUrl,
  getGearRenderUrl,
  getSkinFullBodyPreviewUrl,
  getSkinPreviewPortraitUrl,
  getVillagerPortraitUrl,
} from '../game/portraitStudio';
import {
  getCharSkinDef,
  getWeaponSkinDef,
  SKIN_RARITY_COLOR,
} from '../game/skins';
import type { DiscipleData, GearItem, GearSlot, SkinKind, VillagerEntity } from '../types/game';

export function snapYawDeg(deg: number, step = 30): number {
  return ((Math.round(deg / step) * step) % 360 + 360) % 360;
}

export function useTurntableDrag(initialYaw = 30) {
  const [yawDeg, setYawDeg] = useState<number>(() => snapYawDeg(initialYaw, 30));
  const dragRef = useRef<{ pointerId: number; startX: number; startYaw: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingYawRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const clearDrag = () => {
    dragRef.current = null;
    if (rafRef.current != null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (pendingYawRef.current != null) {
      const finalYaw = pendingYawRef.current;
      pendingYawRef.current = null;
      setYawDeg((prev) => (prev === finalYaw ? prev : finalYaw));
    }
  };

  const bindDrag = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startYaw: yawDeg,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture fallback
      }
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const st = dragRef.current;
      if (!st || st.pointerId !== e.pointerId) return;
      const dx = e.clientX - st.startX;
      const nextYaw = snapYawDeg(st.startYaw + dx * 1.15, 30);
      pendingYawRef.current = nextYaw;
      if (rafRef.current == null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          const targetYaw = pendingYawRef.current;
          pendingYawRef.current = null;
          if (targetYaw != null) {
            setYawDeg((prev) => (prev === targetYaw ? prev : targetYaw));
          }
        });
      }
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      if (dragRef.current?.pointerId === e.pointerId) {
        clearDrag();
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
      }
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
      if (dragRef.current?.pointerId === e.pointerId) {
        clearDrag();
      }
    },
  };

  const rotateStep = (delta = 90) => {
    setYawDeg((prev) => snapYawDeg(prev + delta, 30));
  };

  return { yawDeg, setYawDeg, rotateStep, bindDrag };
}

interface HeroPreviewCenterProps {
  dragProps: ReturnType<typeof useTurntableDrag>['bindDrag'];
  gender?: 0 | 1;
  onToggleGender?: () => void;
  onRotate: () => void;
  locked?: boolean;
  title?: string;
  children: ReactNode;
}

export function HeroPreviewCenter({
  dragProps,
  gender = 0,
  onToggleGender,
  onRotate,
  locked = false,
  title = 'ลากซ้าย-ขวาเพื่อหมุนดูตัวละคร 360°',
  children,
}: HeroPreviewCenterProps) {
  return (
    <div
      className={`rosterHeroCenter isRotatable${locked ? ' isLockedPreview' : ''}`}
      title={title}
      {...dragProps}
    >
      <div className="rosterHeroAura" aria-hidden="true" />
      <div className="rosterHeroPedestal" aria-hidden="true" />
      {children}
      {onToggleGender && (
        <button
          type="button"
          className="heroGenderBtn"
          title="สลับรูปลักษณ์ ชาย/หญิง"
          aria-label="สลับรูปลักษณ์ ชาย หรือ หญิง"
          onClick={onToggleGender}
        >
          {gender === 0 ? '👨 ชาย' : '👩 หญิง'}
        </button>
      )}
      <button
        type="button"
        className="heroRotateBtn"
        title="หมุนมุมมอง 3D"
        aria-label="หมุนมุมมองตัวละคร 3D"
        onClick={onRotate}
      >
        ↻ หมุน
      </button>
    </div>
  );
}

interface CharacterPortraitProps {
  kind: 'disciple' | 'villager';
  disciple?: DiscipleData | null;
  vsIdx?: number;
  villager?: VillagerEntity | null;
  villagerIdx?: number;
  ln?: number;
  charSkinId?: string;
  weaponSkinId?: string;
  fullBody?: boolean;
  yawDeg?: number;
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
  charSkinId,
  weaponSkinId,
  fullBody = false,
  yawDeg = 18,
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
  const activeSkins = getActivePortraitSkins();
  const resolvedCharSkinId =
    charSkinId ??
    (effectiveLn >= 0 ? activeSkins?.equippedCharSkinByLineage?.[effectiveLn] ?? '' : '');
  const resolvedWeaponSkinId =
    weaponSkinId ??
    (effectiveLn >= 0 ? activeSkins?.equippedWeaponSkinByLineage?.[effectiveLn] ?? '' : '');

  const portraitUrl = useMemo(() => {
    if (kind === 'villager' && villager) {
      return getVillagerPortraitUrl(villager, villagerIdx);
    }
    if (kind === 'disciple' && disciple) {
      if (fullBody) {
        return getDiscipleFullBodyUrl(disciple, vsIdx, {
          charSkinId: charSkinId || undefined,
          weaponSkinId: weaponSkinId || undefined,
          yawDeg,
        });
      }
      return getDisciplePortraitUrl(disciple, vsIdx, {
        charSkinId: charSkinId || undefined,
        weaponSkinId: weaponSkinId || undefined,
      });
    }
    return null;
  }, [
    kind,
    fullBody,
    yawDeg,
    disciple?.t,
    disciple?.ln,
    disciple?.g,
    disciple?.name,
    discipleLookKey(disciple?.look),
    eqSig,
    vsIdx,
    resolvedCharSkinId,
    resolvedWeaponSkinId,
    villager?.wk,
    villagerIdx,
    spec,
    p?.gender,
    p?.age,
    p?.hairStyle,
    p?.hairColorIdx,
    p?.skinIdx,
    p?.eyeColorIdx,
    p?.heightCm,
    p?.weightKg,
    p?.clothIdx,
    p?.pantsIdx,
    p?.hatColorIdx,
    p?.hasApron,
    p?.hasBeard,
    p?.hasSkirt,
  ]);

  useEffect(() => {
    setImgFailed(false);
  }, [portraitUrl]);

  const fallbackGlyph =
    kind === 'villager'
      ? '👷'
      : effectiveLn === 0
      ? '⚔️'
      : effectiveLn === 1
      ? '🛡️'
      : effectiveLn === 2
      ? '🪄'
      : effectiveLn === 3
      ? '🏺'
      : effectiveLn === 4
      ? '🏹'
      : effectiveLn === 5
      ? '🔧'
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
      draggable={false}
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
      if (
        style === 'bot_clockwork' ||
        style === 'bot_scrap'
      ) {
        return 'bot';
      }
      if (
        style === 'launcher_rust' ||
        style === 'launcher_gatling' ||
        style === 'launcher_mortar' ||
        style === 'cannon_repeater' ||
        (!style && ln === 5)
      ) {
        return 'launcher';
      }
      if (
        style === 'hammer_thor' ||
        style === 'axe_titan' ||
        style === 'halberd_sky' ||
        style === 'spear_azure' ||
        style === 'steward_mallet' ||
        style === 'hammer_earth_anvil' ||
        style === 'hammer_jade_chisel'
      ) {
        return 'hammer';
      }
      if (style === 'gauntlet_iron' || style === 'gauntlet_nano' || style === 'claw_tiger') return 'gauntlet';
      if (style === 'chakram_star') return 'bracelet';
      if (style === 'bow_runic' || style === 'crossbow_dragon' || (!style && ln === 4)) return 'bow';
      if (style === 'shield_captain') return 'shield_star';
      if (style === 'shield_xianxia' || (!style && ln === 1)) return 'shield_dragon';
      if (style === 'gourd_jade' || (!style && ln === 3)) return 'gourd';
      if (style === 'censer_lotus') return 'censer';
      if (style === 'bell_spirit') return 'bell';
      if (style === 'scroll_alchemy') return 'scroll';
      if (style === 'wand_life') return 'herb_branch';
      if (style === 'fan_phoenix') return 'fan';
      if (style === 'trident_abyss') return 'trident';
      if (
        style === 'staff_lotus' ||
        style === 'scepter_loki' ||
        style === 'wand_elder' ||
        style === 'compass_bagua' ||
        style === 'whisk_daoist' ||
        (!style && ln === 2)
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
      {visualType === 'fan' && (
        <g transform="rotate(-18 32 34)">
          <path d="M12 24 C20 12 44 12 52 24 L34 45 L30 45 Z" fill={`url(#${coreId})`} stroke={`url(#${goldId})`} strokeWidth="2" />
          <rect x="30" y="43" width="4" height="12" rx="1.5" fill={`url(#${goldId})`} />
        </g>
      )}
      {visualType === 'trident' && (
        <g transform="rotate(28 32 32)">
          <rect x="30" y="22" width="4" height="34" rx="2" fill={`url(#${goldId})`} />
          <path d="M22 26 L22 14 M32 24 L32 8 M42 26 L42 14 M22 24 L42 24" stroke={`url(#${coreId})`} strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </g>
      )}
      {visualType === 'gourd' && (
        <g transform="rotate(-14 32 32)">
          <rect x="29" y="10" width="6" height="6" rx="2" fill={`url(#${goldId})`} />
          <circle cx="32" cy="23" r="8" fill="#46a87c" stroke={`url(#${goldId})`} strokeWidth="2" />
          <circle cx="32" cy="40" r="12" fill="#2c8c6c" stroke={`url(#${goldId})`} strokeWidth="2.4" />
          <line x1="21" y1="30" x2="43" y2="30" stroke="#e45468" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {visualType === 'herb_branch' && (
        <g transform="rotate(24 32 32)">
          <path d="M31 54 C30 39 36 27 28 13" fill="none" stroke="#704a2b" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="23" cy="22" rx="6" ry="3" transform="rotate(-35 23 22)" fill="#4ed48c" />
          <ellipse cx="38" cy="18" rx="6" ry="3" transform="rotate(28 38 18)" fill="#6af0a4" />
          <circle cx="28" cy="13" r="5" fill="#ff94c8" stroke="#fff2b8" strokeWidth="1.4" />
        </g>
      )}
      {visualType === 'censer' && (
        <g>
          <path d="M20 22 Q32 10 44 22" fill="none" stroke={`url(#${goldId})`} strokeWidth="2.6" />
          <line x1="23" y1="22" x2="25" y2="33" stroke={`url(#${goldId})`} strokeWidth="1.6" />
          <line x1="41" y1="22" x2="39" y2="33" stroke={`url(#${goldId})`} strokeWidth="1.6" />
          <path d="M20 34 C20 46 25 51 32 51 C39 51 44 46 44 34 Z" fill="#4aa888" stroke={`url(#${goldId})`} strokeWidth="2.2" />
          <circle cx="32" cy="30" r="4" fill="#ffa8d4" />
        </g>
      )}
      {visualType === 'bell' && (
        <g>
          <rect x="30" y="39" width="4" height="16" rx="2" fill={`url(#${goldId})`} />
          <path d="M20 36 L24 18 C25 14 39 14 40 18 L44 36 Z" fill={`url(#${goldId})`} stroke="#fff3c4" strokeWidth="1.6" />
          <circle cx="32" cy="38" r="3.5" fill={`url(#${coreId})`} />
        </g>
      )}
      {visualType === 'scroll' && (
        <g transform="rotate(-16 32 32)">
          <rect x="18" y="16" width="28" height="32" rx="2" fill="#f9eed2" stroke={`url(#${goldId})`} strokeWidth="2" />
          <rect x="15" y="13" width="34" height="5" rx="2.5" fill={`url(#${goldId})`} />
          <rect x="15" y="46" width="34" height="5" rx="2.5" fill={`url(#${goldId})`} />
          <circle cx="32" cy="32" r="6" fill="#44c490" fillOpacity="0.65" />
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
      {visualType === 'launcher' && (
        <g transform="rotate(-16 32 32)">
          <rect x="18" y="32" width="7" height="16" rx="2" fill="#5e3418" />
          <rect x="12" y="21" width="34" height="14" rx="4" fill="#6a4932" stroke={`url(#${goldId})`} strokeWidth="2" />
          <polygon points="44,18 54,15 54,41 44,38" fill={`url(#${goldId})`} />
          <circle cx="52" cy="28" r="4.5" fill={`url(#${coreId})`} />
        </g>
      )}
      {visualType === 'bot' && (
        <g>
          <line x1="32" y1="8" x2="32" y2="16" stroke={`url(#${goldId})`} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="8" r="3" fill={`url(#${coreId})`} />
          <rect x="21" y="16" width="22" height="15" rx="4" fill="#8b6935" stroke={`url(#${goldId})`} strokeWidth="2" />
          <circle cx="27" cy="23" r="3.2" fill={`url(#${coreId})`} />
          <circle cx="37" cy="23" r="2.4" fill="#ffb844" />
          <rect x="18" y="33" width="28" height="20" rx="4" fill="#4f7466" stroke={`url(#${metalId})`} strokeWidth="2" />
          <circle cx="32" cy="43" r="5" fill={`url(#${coreId})`} stroke={`url(#${goldId})`} strokeWidth="1.5" />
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

  useEffect(() => {
    setImgFailed(false);
  }, [gearUrl]);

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
          draggable={false}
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

interface SkinArtworkProps {
  kind: SkinKind;
  skinId: string;
  ln?: number;
  gender?: number;
  fullBody?: boolean;
  partnerSkinId?: string;
  yawDeg?: number;
  className?: string;
  alt?: string;
}

export function SkinArtwork({
  kind,
  skinId,
  ln: lnProp,
  gender = 0,
  fullBody = false,
  partnerSkinId,
  yawDeg = 18,
  className = '',
  alt,
}: SkinArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const charDef = kind === 'char' ? getCharSkinDef(skinId) : undefined;
  const wpnDef = kind === 'weapon' ? getWeaponSkinDef(skinId) : undefined;
  const rarity = charDef?.rarity ?? wpnDef?.rarity ?? 0;
  const rarColor = SKIN_RARITY_COLOR[rarity] ?? '#d8d0bc';
  const icon = charDef?.icon ?? wpnDef?.icon ?? '✨';
  const name = charDef?.name ?? wpnDef?.name ?? 'สกิน';

  const artUrl = useMemo(() => {
    if (fullBody) {
      const ln = lnProp ?? charDef?.ln ?? wpnDef?.ln ?? 0;
      return getSkinFullBodyPreviewUrl({
        ln,
        charSkinId: kind === 'char' ? charDef?.id : partnerSkinId,
        weaponSkinId: kind === 'weapon' ? wpnDef?.id : partnerSkinId,
        gender,
        tier: 2,
        yawDeg,
      });
    }
    if (kind === 'char' && charDef) {
      return getSkinPreviewPortraitUrl({
        ln: lnProp ?? charDef.ln,
        charSkinId: charDef.id,
        gender,
        tier: 2,
      });
    }
    if (kind === 'weapon' && wpnDef) {
      return getGearRenderUrl({
        slot: 'weapon',
        style: wpnDef.style,
        ln: wpnDef.ln,
        rarity: wpnDef.rarity,
        fxColor: wpnDef.fxColor,
      });
    }
    return null;
  }, [kind, skinId, lnProp, charDef, wpnDef, gender, fullBody, partnerSkinId, yawDeg, rarity]);

  useEffect(() => {
    setImgFailed(false);
  }, [artUrl]);

  return (
    <div
      className={`gearArtFrame rarity-${rarity} ${className}`.trim()}
      style={{ '--rar-color': rarColor } as CSSProperties}
    >
      {artUrl && !imgFailed ? (
        <img
          src={artUrl}
          alt={alt ?? name}
          draggable={false}
          className={fullBody || kind === 'char' ? 'sectPortraitImg' : 'gearArtImg'}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span style={{ fontSize: 24 }}>{icon}</span>
      )}
    </div>
  );
}
