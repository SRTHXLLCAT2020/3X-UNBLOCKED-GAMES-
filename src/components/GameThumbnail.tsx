import { useState } from 'react';
import type { ArtMotif, GameDefinition } from '../types';

function MotifArt({ motif, p, seed }: { motif: ArtMotif; p: GameDefinition['palette']; seed: number }) {
  const uid = `g${seed}`;
  const gridLines = (
    <g opacity="0.22" stroke={p.primary} strokeWidth="0.75">
      <line x1="0" y1="90" x2="240" y2="90" />
      <line x1="0" y1="112" x2="240" y2="112" />
      <line x1="0" y1="138" x2="240" y2="138" />
      <line x1="120" y1="68" x2="0" y2="165" />
      <line x1="120" y1="68" x2="60" y2="180" />
      <line x1="120" y1="68" x2="120" y2="180" />
      <line x1="120" y1="68" x2="180" y2="180" />
      <line x1="120" y1="68" x2="240" y2="165" />
    </g>
  );

  switch (motif) {
    case 'slope':
      return (
        <>
          {gridLines}
          <polygon points="88,46 152,46 218,180 22,180" fill={p.secondary} opacity="0.25" />
          <line x1="88" y1="46" x2="22" y2="180" stroke={p.primary} strokeWidth="2.5" />
          <line x1="152" y1="46" x2="218" y2="180" stroke={p.primary} strokeWidth="2.5" />
          <rect x="138" y="88" width="22" height="22" rx="3" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1.2" />
          <rect x="76" y="106" width="18" height="18" rx="2" fill="#EF4444" opacity="0.9" />
          <circle cx="114" cy="134" r="19" fill={`url(#ball${uid})`} />
        </>
      );
    case 'tunnel':
    case 'vortex':
    case 'prism':
      return (
        <>
          {[78, 58, 40, 25, 14].map((r, i) => (
            <polygon
              key={r}
              points={`120,${90 - r} ${120 + r * 0.9},${90 - r * 0.45} ${120 + r * 0.9},${90 + r * 0.45} 120,${90 + r} ${120 - r * 0.9},${90 + r * 0.45} ${120 - r * 0.9},${90 - r * 0.45}`}
              fill="none"
              stroke={i % 2 === 0 ? p.primary : p.accent}
              strokeWidth={i === 0 ? 3 : 2}
              opacity={0.95 - i * 0.14}
              transform={`rotate(${i * (motif === 'vortex' ? 18 : motif === 'prism' ? 10 : 0)} 120 90)`}
            />
          ))}
          <circle cx="120" cy="90" r="10" fill={p.primary} opacity="0.9" />
          <circle cx="120" cy="136" r="11" fill="#F8FAFC" stroke={p.primary} strokeWidth="3" />
          <line x1="120" y1="90" x2="45" y2="180" stroke={p.primary} strokeWidth="1.2" opacity="0.35" />
          <line x1="120" y1="90" x2="195" y2="180" stroke={p.accent} strokeWidth="1.2" opacity="0.35" />
        </>
      );
    case 'rail':
    case 'skydrop':
      return (
        <>
          {motif === 'skydrop' ? (
            <>
              {[72, 50, 32].map((r, i) => (
                <circle key={r} cx="120" cy="90" r={r} fill="none" stroke={i % 2 === 0 ? p.primary : p.accent} strokeWidth="5" strokeDasharray="34 18" opacity={0.85 - i * 0.2} />
              ))}
              <circle cx="120" cy="90" r="11" fill="#F8FAFC" />
              <path d="M104 70 L120 88 L136 70" stroke={p.primary} strokeWidth="3" fill="none" />
            </>
          ) : (
            <>
              <line x1="100" y1="40" x2="36" y2="180" stroke={p.primary} strokeWidth="5" />
              <line x1="120" y1="40" x2="120" y2="180" stroke={p.accent} strokeWidth="5" />
              <line x1="140" y1="40" x2="204" y2="180" stroke={p.primary} strokeWidth="5" />
              <rect x="64" y="102" width="38" height="10" rx="3" fill="#EF4444" />
              <circle cx="120" cy="126" r="13" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="176" cy="144" r="6" fill="#F59E0B" />
            </>
          )}
        </>
      );
    case 'football':
    case 'freekick':
    case 'penalty':
      return (
        <>
          <rect x="16" y="42" width="208" height="118" rx="8" fill="#0B3B2B" stroke="#34D399" strokeWidth="1.5" opacity="0.85" />
          {[48, 84, 120, 156, 192].map((x) => (
            <line key={x} x1={x} y1="42" x2={x} y2="160" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />
          ))}
          {motif === 'football' ? (
            <>
              <path d="M58 134 Q120 56 184 88" fill="none" stroke="#F59E0B" strokeWidth="3" strokeDasharray="6 5" />
              <ellipse cx="182" cy="88" rx="14" ry="8" fill="#D97706" stroke="#FDE68A" strokeWidth="1.5" transform="rotate(-18 182 88)" />
              <circle cx="58" cy="134" r="9" fill="#38BDF8" />
              <circle cx="132" cy="112" r="8" fill="#EF4444" />
            </>
          ) : (
            <>
              <rect x="66" y="54" width="108" height="52" fill="none" stroke="#F8FAFC" strokeWidth="3" />
              <path d="M120 148 Q160 112 156 72" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="5 4" />
              <circle cx="156" cy="72" r="10" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
              <circle cx="102" cy="84" r="11" fill="#EF4444" opacity="0.85" />
            </>
          )}
        </>
      );
    case 'hoops':
    case 'street-hoops':
      return (
        <>
          <rect x="134" y="40" width="66" height="46" rx="4" fill="#0F172A" stroke={p.primary} strokeWidth="2.5" />
          <rect x="151" y="54" width="32" height="22" fill="none" stroke={p.accent} strokeWidth="2" />
          <line x1="138" y1="88" x2="180" y2="88" stroke="#EF4444" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M142 90 L149 116 L169 116 L176 90" fill="none" stroke="#E2E8F0" strokeWidth="1.5" opacity="0.7" />
          <path d="M40 132 Q96 24 156 78" fill="none" stroke={p.primary} strokeWidth="2.5" strokeDasharray="6 5" />
          <circle cx="88" cy="64" r="17" fill="#F97316" stroke="#FED7AA" strokeWidth="1.5" />
          <path d="M71 64 H105 M88 47 V81" stroke="#7C2D12" strokeWidth="1.5" />
        </>
      );
    case 'hockey':
    case 'pingpong':
      return (
        <>
          <rect x="20" y="34" width="200" height="114" rx="14" fill="#0A1428" stroke={p.primary} strokeWidth="2.5" />
          <line x1="120" y1="34" x2="120" y2="148" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" strokeDasharray={motif === 'pingpong' ? '6 5' : undefined} />
          <circle cx="120" cy="91" r="24" fill="none" stroke={p.accent} strokeWidth="1.8" opacity="0.55" />
          {motif === 'hockey' ? (
            <>
              <circle cx="60" cy="91" r="14" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="180" cy="91" r="14" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="126" cy="76" r="8" fill="#F8FAFC" />
            </>
          ) : (
            <>
              <rect x="38" y="64" width="10" height="50" rx="4" fill="#38BDF8" />
              <rect x="192" y="76" width="10" height="50" rx="4" fill="#EF4444" />
              <line x1="56" y1="88" x2="150" y2="66" stroke="#FDE68A" strokeWidth="2" strokeDasharray="4 4" />
              <circle cx="152" cy="66" r="7" fill="#F8FAFC" />
            </>
          )}
        </>
      );
    case 'baseball':
      return (
        <>
          <path d="M120 162 L24 68 Q120 12 216 68 Z" fill="#0F3D2E" stroke="#34D399" strokeWidth="1.5" opacity="0.8" />
          <polygon points="120,148 92,120 120,94 148,120" fill="#78350F" opacity="0.7" />
          <path d="M120 144 Q142 94 188 50" fill="none" stroke="#F59E0B" strokeWidth="3" strokeDasharray="5 4" />
          <circle cx="184" cy="54" r="9" fill="#F8FAFC" stroke="#EF4444" strokeWidth="2" />
          <rect x="94" y="138" width="46" height="7" rx="3" fill="#F59E0B" transform="rotate(-24 114 142)" />
        </>
      );
    case 'drift':
    case 'hyperdrift':
    case 'grandprix':
      return (
        <>
          <path d="M10 156 Q68 58 148 82 T232 42" fill="none" stroke="#1E293B" strokeWidth="52" strokeLinecap="round" />
          <path d="M10 156 Q68 58 148 82 T232 42" fill="none" stroke={p.primary} strokeWidth="2" strokeDasharray="10 8" opacity="0.7" />
          <circle cx="88" cy="116" r="18" fill={p.accent} opacity="0.32" />
          <circle cx="74" cy="126" r="12" fill="#E2E8F0" opacity="0.25" />
          <g transform="translate(118 86) rotate(-26)">
            <rect x="-24" y="-12" width="48" height="24" rx="7" fill={p.primary} stroke="#FFFFFF" strokeWidth="1.5" />
            <rect x="-8" y="-8" width="22" height="16" rx="3" fill="#0F172A" />
            <line x1="-26" y1="-8" x2="-46" y2="-8" stroke="#EF4444" strokeWidth="3" />
            <line x1="-26" y1="8" x2="-46" y2="8" stroke="#EF4444" strokeWidth="3" />
          </g>
        </>
      );
    case 'moto':
    case 'offroad':
      return (
        <>
          <path d="M0 144 Q64 144 96 104 T180 120 T240 94 L240 180 L0 180 Z" fill="#1E1B2E" stroke={p.primary} strokeWidth="2" />
          <g transform="translate(120 68) rotate(-22)">
            <circle cx="-22" cy="14" r="12" fill="#0F172A" stroke={p.primary} strokeWidth="4" />
            <circle cx="22" cy="14" r="12" fill="#0F172A" stroke={p.primary} strokeWidth="4" />
            <path d="M-22 14 L-4 -2 L14 0 L22 14 M-4 -2 L8 -16" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="8" cy="-22" r="7" fill={p.accent} />
          </g>
          <path d="M62 84 Q80 72 94 74" stroke="#F59E0B" strokeWidth="2.5" fill="none" />
        </>
      );
    case 'highway':
    case 'hover':
    case 'drag':
      return (
        <>
          <polygon points="88,42 152,42 222,180 18,180" fill="#111827" stroke={p.primary} strokeWidth="1.5" />
          <line x1="112" y1="42" x2="86" y2="180" stroke="#F8FAFC" strokeOpacity="0.35" strokeDasharray="10 10" strokeWidth="2" />
          <line x1="128" y1="42" x2="154" y2="180" stroke="#F8FAFC" strokeOpacity="0.35" strokeDasharray="10 10" strokeWidth="2" />
          <rect x="76" y="88" width="26" height="32" rx="5" fill="#EF4444" opacity="0.88" />
          <rect x="136" y="70" width="24" height="28" rx="5" fill={p.accent} opacity="0.85" />
          <rect x="104" y="122" width="32" height="42" rx="7" fill={p.primary} stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="111" y="158" width="6" height="16" rx="3" fill="#38BDF8" />
          <rect x="123" y="158" width="6" height="16" rx="3" fill="#38BDF8" />
        </>
      );
    case 'crimson-arena':
    case 'shell':
    case 'zombie':
      return (
        <>
          {gridLines}
          <circle cx="120" cy="92" r="56" fill="none" stroke={p.primary} strokeWidth="1.2" strokeDasharray="6 6" opacity="0.5" />
          <circle cx="120" cy="92" r="14" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="120" y1="92" x2="178" y2="54" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="182" cy="51" r="6" fill="#FDE68A" />
          <circle cx="62" cy="64" r="12" fill={motif === 'zombie' ? '#34D399' : '#EF4444'} />
          <circle cx="188" cy="118" r="13" fill={motif === 'zombie' ? '#10B981' : '#EF4444'} />
          <circle cx="72" cy="126" r="10" fill={motif === 'shell' ? '#F59E0B' : '#A855F7'} />
        </>
      );
    case 'sniper-strike':
    case 'sniper-city':
      return (
        <>
          <rect x="24" y="64" width="38" height="116" fill="#0F172A" />
          <rect x="74" y="42" width="44" height="138" fill="#131B31" />
          <rect x="166" y="54" width="50" height="126" fill="#0F172A" />
          <circle cx="120" cy="90" r="52" fill="none" stroke={p.primary} strokeWidth="3" />
          <line x1="60" y1="90" x2="180" y2="90" stroke={p.primary} strokeWidth="1.6" />
          <line x1="120" y1="30" x2="120" y2="150" stroke={p.primary} strokeWidth="1.6" />
          <circle cx="120" cy="90" r="9" fill="#EF4444" />
        </>
      );
    case 'shmup':
    case 'asteroid':
      return (
        <>
          {[
            [36, 38], [84, 52], [190, 44], [156, 128], [48, 134], [204, 112], [116, 26],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 1.8 : 1.1} fill="#E2E8F0" opacity="0.7" />
          ))}
          {motif === 'shmup' ? (
            <>
              <polygon points="120,104 98,144 120,134 142,144" fill={p.primary} stroke="#FFFFFF" strokeWidth="1.5" />
              <line x1="120" y1="96" x2="120" y2="48" stroke="#38BDF8" strokeWidth="3" strokeDasharray="10 6" />
              <polygon points="74,48 92,66 56,66" fill="#EF4444" />
              <polygon points="166,48 184,66 148,66" fill="#A855F7" />
            </>
          ) : (
            <>
              <polygon points="62,48 90,42 104,64 88,92 54,84 48,62" fill="none" stroke={p.primary} strokeWidth="2.5" />
              <polygon points="172,96 202,92 212,120 188,136 162,122" fill="none" stroke={p.accent} strokeWidth="2.5" />
              <polygon points="124,104 110,138 124,130 138,138" fill="none" stroke="#F8FAFC" strokeWidth="2.5" />
            </>
          )}
        </>
      );
    case 'tank':
      return (
        <>
          <rect x="24" y="42" width="192" height="106" rx="4" fill="#0B1120" stroke="#334155" strokeWidth="4" />
          <rect x="108" y="64" width="24" height="58" fill="#1E293B" stroke="#475569" strokeWidth="2" />
          <g transform="translate(64 96)">
            <rect x="-16" y="-12" width="32" height="24" rx="4" fill="#38BDF8" />
            <rect x="4" y="-3" width="22" height="6" rx="2" fill="#E0F2FE" />
          </g>
          <g transform="translate(178 96)">
            <rect x="-16" y="-12" width="32" height="24" rx="4" fill="#EF4444" />
            <rect x="-26" y="-3" width="22" height="6" rx="2" fill="#FECACA" />
          </g>
          <path d="M90 93 L142 66 L160 88" fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 4" />
        </>
      );
    case 'shadow-run':
    case 'ninja':
    case 'cavern':
    case 'jetpack':
    case 'temple':
    case 'rift':
    case 'geo':
    case 'flappy':
      return (
        <>
          {motif === 'rift' ? (
            <>
              <rect x="20" y="114" width="84" height="14" rx="3" fill="#38BDF8" />
              <rect x="128" y="88" width="90" height="14" rx="3" fill="#EF4444" />
              <line x1="120" y1="0" x2="120" y2="180" stroke="#FFFFFF" strokeOpacity="0.2" strokeDasharray="5 5" />
              <rect x="86" y="76" width="24" height="24" rx="5" fill="#F8FAFC" />
            </>
          ) : motif === 'temple' ? (
            <>
              <rect x="20" y="124" width="200" height="18" rx="3" fill="#1E293B" />
              <rect x="46" y="122" width="52" height="8" rx="2" fill="#EF4444" />
              <rect x="140" y="122" width="52" height="8" rx="2" fill="#38BDF8" />
              <circle cx="72" cy="96" r="14" fill="#EF4444" stroke="#FECACA" strokeWidth="2" />
              <circle cx="166" cy="96" r="14" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="2" />
              <polygon points="120,42 132,62 120,76 108,62" fill="#F59E0B" />
            </>
          ) : motif === 'geo' ? (
            <>
              <line x1="0" y1="132" x2="240" y2="132" stroke={p.primary} strokeWidth="3" />
              <polygon points="116,132 130,96 144,132" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1.5" />
              <polygon points="148,132 162,96 176,132" fill="#EF4444" stroke="#FCA5A5" strokeWidth="1.5" />
              <rect x="64" y="72" width="32" height="32" rx="4" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.5" transform="rotate(24 80 88)" />
            </>
          ) : motif === 'flappy' ? (
            <>
              <rect x="138" y="0" width="30" height="58" rx="4" fill={p.secondary} stroke={p.primary} strokeWidth="2" />
              <rect x="138" y="114" width="30" height="66" rx="4" fill={p.secondary} stroke={p.primary} strokeWidth="2" />
              <polygon points="72,88 100,76 92,88 100,100" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.5" />
            </>
          ) : (
            <>
              <rect x="0" y="128" width="110" height="52" fill="#111827" />
              <rect x="138" y="112" width="102" height="68" fill="#111827" />
              <rect x="148" y="42" width="12" height="56" rx="6" fill="#EF4444" opacity="0.9" />
              <circle cx="88" cy="82" r="14" fill={p.primary} stroke="#FFFFFF" strokeWidth="2" />
              <path d="M54 96 L78 86" stroke={p.accent} strokeWidth="5" strokeLinecap="round" opacity="0.8" />
            </>
          )}
        </>
      );
    case 'breaker':
      return (
        <>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={34 + c * 36}
                y={34 + r * 18}
                width="31"
                height="13"
                rx="3"
                fill={r === 0 ? '#EF4444' : r === 1 ? '#A855F7' : '#38BDF8'}
                opacity={0.92}
              />
            ))
          )}
          <circle cx="136" cy="108" r="9" fill="#F8FAFC" />
          <rect x="86" y="140" width="68" height="11" rx="5.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
        </>
      );
    case 'snake':
      return (
        <>
          <path d="M44 124 H94 V76 H156 V112 H188" fill="none" stroke={p.primary} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="188" cy="112" r="11" fill="#F8FAFC" />
          <circle cx="188" cy="112" r="6" fill={p.secondary} />
          <circle cx="192" cy="54" r="10" fill="#EF4444" stroke="#FECACA" strokeWidth="2" />
        </>
      );
    case 'pacmaze':
      return (
        <>
          <rect x="28" y="34" width="184" height="114" rx="10" fill="#070C1B" stroke="#3B82F6" strokeWidth="3" />
          <path d="M60 92 A22 22 0 1 1 82 114 L60 92 Z" fill="#FACC15" transform="rotate(-12 60 92)" />
          {[112, 134, 156].map((x) => (
            <circle key={x} cx={x} cy="92" r="4" fill="#FDE68A" />
          ))}
          <path d="M168 106 V86 A14 14 0 0 1 196 86 V106 L189 99 L182 106 L175 99 Z" fill="#EF4444" />
        </>
      );
    case 'gravflip':
    case 'duel':
    case 'stack':
      return motif === 'stack' ? (
        <>
          <rect x="64" y="132" width="112" height="18" rx="3" fill="#3B82F6" />
          <rect x="74" y="112" width="92" height="18" rx="3" fill="#6366F1" />
          <rect x="82" y="92" width="76" height="18" rx="3" fill="#8B5CF6" />
          <rect x="92" y="72" width="56" height="18" rx="3" fill="#EC4899" />
          <rect x="118" y="48" width="56" height="18" rx="3" fill="#EF4444" />
        </>
      ) : motif === 'duel' ? (
        <>
          <line x1="20" y1="142" x2="220" y2="142" stroke="#334155" strokeWidth="3" />
          <g stroke="#38BDF8" strokeWidth="5" strokeLinecap="round">
            <circle cx="84" cy="70" r="10" fill="#38BDF8" />
            <line x1="84" y1="80" x2="84" y2="112" />
            <line x1="84" y1="90" x2="114" y2="88" />
            <line x1="84" y1="112" x2="68" y2="140" />
            <line x1="84" y1="112" x2="100" y2="140" />
          </g>
          <g stroke="#EF4444" strokeWidth="5" strokeLinecap="round">
            <circle cx="156" cy="70" r="10" fill="#EF4444" />
            <line x1="156" y1="80" x2="156" y2="112" />
            <line x1="156" y1="90" x2="128" y2="92" />
            <line x1="156" y1="112" x2="140" y2="140" />
            <line x1="156" y1="112" x2="172" y2="140" />
          </g>
        </>
      ) : (
        <>
          <rect x="0" y="28" width="240" height="12" fill="#38BDF8" opacity="0.7" />
          <rect x="0" y="138" width="240" height="12" fill="#A855F7" opacity="0.7" />
          <rect x="134" y="40" width="14" height="58" rx="3" fill="#EF4444" />
          <rect x="86" y="112" width="24" height="24" rx="5" fill="#F8FAFC" />
          <path d="M98 106 L98 62 M90 70 L98 62 L106 70" stroke="#38BDF8" strokeWidth="3" fill="none" />
        </>
      );
    case '2048':
      return (
        <>
          {[
            ['64', '#3B82F6', 58, 36],
            ['256', '#8B5CF6', 124, 36],
            ['512', '#EC4899', 58, 102],
            ['2048', '#EF4444', 124, 102],
          ].map(([label, bg, x, y]) => (
            <g key={String(label)}>
              <rect x={Number(x)} y={Number(y)} width="58" height="56" rx="10" fill={String(bg)} />
              <text x={Number(x) + 29} y={Number(y) + 34} textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="800" fontFamily="Outfit, sans-serif">
                {label}
              </text>
            </g>
          ))}
        </>
      );
    case 'circuit':
      return (
        <>
          <path d="M40 90 H90 V56 H150 V124 H200" fill="none" stroke={p.primary} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="90" r="14" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="200" cy="124" r="14" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect x="74" y="40" width="32" height="32" rx="6" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
          <rect x="134" y="108" width="32" height="32" rx="6" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
        </>
      );
    case 'mines':
      return (
        <>
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const x = 58 + c * 32;
              const y = 46 + r * 32;
              const isMine = r === 1 && c === 2;
              const isFlag = r === 0 && c === 1;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width="28" height="28" rx="5" fill={isMine ? '#EF4444' : '#1E293B'} stroke="#334155" strokeWidth="1.5" />
                  {isMine && <circle cx={x + 14} cy={y + 14} r="7" fill="#0F172A" />}
                  {isFlag && <polygon points={`${x + 10},${y + 7} ${x + 22},${y + 12} ${x + 10},${y + 18}`} fill="#F59E0B" />}
                  {r === 2 && c === 1 && <text x={x + 14} y={y + 19} textAnchor="middle" fill="#38BDF8" fontSize="14" fontWeight="800">2</text>}
                </g>
              );
            })
          )}
        </>
      );
    case 'chess':
      return (
        <>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={64 + c * 28}
                y={34 + r * 28}
                width="28"
                height="28"
                fill={(r + c) % 2 === 0 ? '#1E293B' : '#0B1221'}
              />
            ))
          )}
          <rect x="64" y="34" width="112" height="112" fill="none" stroke={p.primary} strokeWidth="2" />
          <text x="92" y="84" textAnchor="middle" fill="#38BDF8" fontSize="28">♞</text>
          <text x="148" y="112" textAnchor="middle" fill="#EF4444" fontSize="28">♛</text>
        </>
      );
    case 'connect4':
      return (
        <>
          <rect x="44" y="34" width="152" height="114" rx="12" fill="#1E3A8A" stroke="#38BDF8" strokeWidth="2" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const color = r === 2 && c < 3 ? '#EF4444' : r === 1 && c === 2 ? '#FACC15' : r === 2 && c === 3 ? '#FACC15' : '#07090F';
              return <circle key={`${r}-${c}`} cx={70 + c * 33} cy={60 + r * 32} r="12" fill={color} />;
            })
          )}
        </>
      );
    case 'tictactoe':
      return (
        <>
          <line x1="94" y1="36" x2="94" y2="148" stroke="#475569" strokeWidth="4" />
          <line x1="146" y1="36" x2="146" y2="148" stroke="#475569" strokeWidth="4" />
          <line x1="54" y1="74" x2="186" y2="74" stroke="#475569" strokeWidth="4" />
          <line x1="54" y1="112" x2="186" y2="112" stroke="#475569" strokeWidth="4" />
          <path d="M62 46 L82 66 M82 46 L62 66" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
          <path d="M110 84 L130 104 M130 84 L110 104" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
          <circle cx="166" cy="56" r="11" fill="none" stroke="#EF4444" strokeWidth="5" />
          <circle cx="72" cy="130" r="11" fill="none" stroke="#EF4444" strokeWidth="5" />
        </>
      );
    case 'tetris':
      return (
        <>
          <rect x="86" y="42" width="22" height="22" rx="3" fill="#38BDF8" />
          <rect x="108" y="42" width="22" height="22" rx="3" fill="#38BDF8" />
          <rect x="130" y="42" width="22" height="22" rx="3" fill="#38BDF8" />
          <rect x="108" y="64" width="22" height="22" rx="3" fill="#38BDF8" />
          <rect x="64" y="108" width="22" height="22" rx="3" fill="#A855F7" />
          <rect x="64" y="130" width="22" height="22" rx="3" fill="#A855F7" />
          <rect x="86" y="130" width="22" height="22" rx="3" fill="#A855F7" />
          <rect x="130" y="130" width="22" height="22" rx="3" fill="#EF4444" />
          <rect x="152" y="130" width="22" height="22" rx="3" fill="#EF4444" />
          <rect x="130" y="108" width="22" height="22" rx="3" fill="#F59E0B" />
        </>
      );
    case 'memory':
    case 'match3':
      return (
        <>
          {[0, 1, 2].map((c) => (
            <g key={c}>
              <rect x={48 + c * 50} y="48" width="42" height="84" rx="8" fill="#1E293B" stroke={c === 1 ? p.accent : p.primary} strokeWidth="2.5" />
              <circle cx={69 + c * 50} cy="90" r="12" fill={c === 0 ? '#38BDF8' : c === 1 ? '#EF4444' : '#A855F7'} />
            </g>
          ))}
        </>
      );
    case 'wordvault':
      return (
        <>
          {[
            ['G', '#10B981'],
            ['A', '#1E293B'],
            ['M', '#F59E0B'],
            ['E', '#10B981'],
            ['S', '#1E293B'],
          ].map(([ch, bg], i) => (
            <g key={i}>
              <rect x={28 + i * 38} y="70" width="33" height="42" rx="6" fill={bg} stroke="#475569" strokeWidth="1.5" />
              <text x={44.5 + i * 38} y="97" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800" fontFamily="Outfit, sans-serif">
                {ch}
              </text>
            </g>
          ))}
        </>
      );
  }
}

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function BackdropPattern({ pattern, color, seed }: { pattern: string; color: string; seed: number }) {
  const op = 0.14;
  switch (pattern) {
    case 'rings':
      return (
        <g fill="none" stroke={color} strokeOpacity={op} strokeWidth="1.2">
          <circle cx={40 + (seed % 160)} cy={35 + (seed % 90)} r={24 + (seed % 20)} />
          <circle cx={40 + (seed % 160)} cy={35 + (seed % 90)} r={48 + (seed % 24)} />
          <circle cx={40 + (seed % 160)} cy={35 + (seed % 90)} r={74 + (seed % 22)} />
        </g>
      );
    case 'lines':
      return (
        <g stroke={color} strokeOpacity={op} strokeWidth="1.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={-20 + i * 48 + (seed % 20)} y1="180" x2={40 + i * 48 + (seed % 20)} y2="0" />
          ))}
        </g>
      );
    case 'stars':
      return (
        <g fill={color} fillOpacity={0.35}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <circle
              key={i}
              cx={(seed * (i + 3) * 17) % 236}
              cy={(seed * (i + 5) * 23) % 160}
              r={1 + ((seed + i) % 3) * 0.7}
            />
          ))}
        </g>
      );
    case 'hex':
      return (
        <g fill="none" stroke={color} strokeOpacity={op} strokeWidth="1.2">
          <polygon points="36,24 58,24 69,43 58,62 36,62 25,43" />
          <polygon points="184,112 206,112 217,131 206,150 184,150 173,131" />
        </g>
      );
    case 'ticks':
      return (
        <g stroke={color} strokeOpacity={0.28} strokeWidth="1.8">
          <path d="M12 26 V12 H26" fill="none" />
          <path d="M228 26 V12 H214" fill="none" />
          <path d="M12 154 V168 H26" fill="none" />
          <path d="M228 154 V168 H214" fill="none" />
        </g>
      );
    case 'horizon':
      return (
        <g>
          <circle cx={60 + (seed % 120)} cy="128" r="36" fill={color} fillOpacity="0.14" />
          <line x1="0" y1="128" x2="240" y2="128" stroke={color} strokeOpacity="0.22" strokeWidth="1.2" />
        </g>
      );
    case 'dots':
      return (
        <g fill={color} fillOpacity={0.2}>
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <circle key={`${r}-${c}`} cx={24 + c * 48} cy={22 + r * 44} r="1.8" />
            ))
          )}
        </g>
      );
    default:
      return (
        <g stroke={color} strokeOpacity={0.1} strokeWidth="0.9">
          {[48, 96, 144, 192].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="180" />)}
          {[45, 90, 135].map((y) => <line key={y} x1="0" y1={y} x2="240" y2={y} />)}
        </g>
      );
  }
}

export function GameThumbnail({
  game,
  className = 'w-full h-full',
}: {
  game: GameDefinition;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const seed = hashId(game.id);

  if (game.thumbnailImage && !imgError) {
    return (
      <div className={`${className} relative bg-[#0F1320]`}>
        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#161C2E] via-[#0F1320] to-[#161C2E]" />
        )}
        <img
          src={game.thumbnailImage}
          alt={game.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    );
  }

  const p = game.palette;
  const angle = 110 + (seed % 140);
  const cx = 18 + (seed % 64);
  const cy = 18 + ((seed >> 3) % 54);
  const pattern = game.tuning?.pattern || ['grid', 'rings', 'lines', 'stars', 'dots', 'hex', 'ticks', 'horizon'][seed % 8];
  const shiftX = ((seed % 17) - 8) * 1.1;
  const shiftY = (((seed >> 2) % 13) - 6) * 0.9;
  const scale = 0.94 + ((seed % 10) * 0.015);
  const mono = game.title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();

  return (
    <div
      className={`${className} relative overflow-hidden`}
      style={{
        background: `radial-gradient(circle at ${cx}% ${cy}%, ${p.primary}33 0%, transparent 62%), radial-gradient(circle at ${100 - cx}% ${100 - cy}%, ${p.accent}24 0%, transparent 56%), linear-gradient(${angle}deg, ${p.bgFrom}, ${p.bgTo})`,
      }}
    >
      <svg viewBox="0 0 240 180" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={`ballg${seed}`} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor={p.primary} />
            <stop offset="100%" stopColor={p.secondary} />
          </radialGradient>
        </defs>
        <BackdropPattern pattern={pattern} color={seed % 2 === 0 ? p.primary : p.accent} seed={seed} />
        <g transform={`translate(${120 + shiftX} ${90 + shiftY}) scale(${scale}) translate(-120 -90)`}>
          <MotifArt motif={game.artMotif} p={p} seed={seed} />
        </g>
        <text
          x="228"
          y="24"
          textAnchor="end"
          fill="#FFFFFF"
          fillOpacity="0.22"
          fontSize="11"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {mono}
        </text>
      </svg>
      {game.subgenre && (
        <span className="pointer-events-none absolute bottom-2 left-2 text-[9px] font-mono font-bold uppercase tracking-wider text-white/80 bg-[#07090F]/65 px-1.5 py-0.5 rounded">
          {game.subgenre}
        </span>
      )}
    </div>
  );
}
