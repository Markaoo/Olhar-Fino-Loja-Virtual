/*
 * IMAGENS DE AMBIENTE DA MARCA (ilustração vetorial feita para o site)
 * Natureza nas cores da Olhar Fino, modelos em silhueta e a assinatura da marca.
 * São ilustrações: não mostram armações do catálogo (as fotos de produto são reais).
 * Vetor = nítido em qualquer tela e leve para carregar.
 */

const GOLD = "#B8924A";
const VINHO = "#4A1F2D";
const VINHO_ESCURO = "#2E111A";
const MARFIM = "#F7F3ED";

type SceneProps = { className?: string; title?: string };

/** Assinatura da marca: símbolo + nome, usada dentro das cenas. */
function BrandSignature({ x, y, scale = 1, light = true }: { x: number; y: number; scale?: number; light?: boolean }) {
  const ink = light ? MARFIM : VINHO;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 34 C 22 6, 74 -2, 112 18 C 78 6, 34 10, 0 34 Z" fill={ink} />
      <path d="M0 34 C 30 22, 68 22, 100 34 C 70 52, 30 52, 0 34 Z" fill="none" stroke={GOLD} strokeWidth="3.2" strokeLinecap="round" />
      <text x="128" y="22" fill={ink} style={{ font: "500 15px var(--font-sans, 'DM Sans', sans-serif)", letterSpacing: "0.32em" }}>
        ÓTICAS
      </text>
      <text x="126" y="52" fill={ink} style={{ font: "600 34px var(--font-serif, 'Cormorant Garamond', Georgia, serif)" }}>
        Olhar Fino
      </text>
    </g>
  );
}

/** Textura de grão fotográfico, bem suave. */
function Grain({ id }: { id: string }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n" />
      <feColorMatrix in="n" type="saturate" values="0" />
      <feComponentTransfer>
        <feFuncA type="linear" slope="0.07" />
      </feComponentTransfer>
      <feComposite in2="SourceGraphic" operator="in" />
    </filter>
  );
}

function Pines({ y, color, seed = 1, from = 0, to = 1600, h = 70 }: { y: number; color: string; seed?: number; from?: number; to?: number; h?: number }) {
  const trees: string[] = [];
  let s = seed;
  for (let x = from; x < to; ) {
    s = (s * 9301 + 49297) % 233280;
    const r = s / 233280;
    const th = h * (0.6 + r * 0.7);
    const w = th * 0.38;
    trees.push(`M${x} ${y} L${x + w / 2} ${y - th} L${x + w} ${y} Z`);
    x += w * (0.45 + r * 0.5);
  }
  return <path d={trees.join(" ")} fill={color} />;
}

/* Perfil feminino com cabelo longo, virado para a esquerda. Coordenadas locais 0–660 × 0–800. */
const WOMAN =
  "M250 800 C262 740 300 700 316 650 C326 620 322 590 322 560 C322 540 326 528 330 522 C300 522 270 518 258 508 C240 496 236 482 240 470 C242 462 246 458 244 454 C232 450 228 444 232 438 C236 434 238 432 234 430 C226 426 226 420 234 414 C236 408 236 404 230 400 C218 398 204 396 200 388 C198 380 204 372 212 362 C228 342 246 326 254 316 C250 300 246 286 250 268 C256 230 266 200 290 176 C330 132 400 118 460 132 C540 150 590 220 590 320 C590 400 570 460 580 540 C590 610 620 660 640 720 C650 760 660 790 660 800 Z";

/* Perfil masculino de cabelo curto, virado para a esquerda (espelhado na cena). */
const MAN =
  "M240 800 C256 740 290 700 306 650 C318 615 316 585 316 556 C316 540 320 530 326 524 C296 526 262 524 250 512 C236 500 232 484 236 470 C238 462 242 458 240 454 C228 450 226 444 230 438 C234 434 236 432 232 430 C224 426 224 420 232 414 C234 408 234 404 228 400 C214 398 198 396 194 386 C192 378 198 370 206 360 C222 340 240 324 248 314 C244 298 240 284 244 266 C250 232 258 206 278 186 C300 160 330 146 370 140 C410 128 470 130 510 150 C560 176 580 230 576 300 C574 350 560 390 540 420 C530 440 528 470 536 500 C548 560 600 610 660 650 C700 680 720 760 730 800 Z";

/** Cena principal: serra e mata ao entardecer, modelo de óculos de grau. */
export function HeroScene({ className, title = "Ilustração: mulher de óculos diante de uma serra ao entardecer, com a marca Óticas Olhar Fino" }: SceneProps) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMid slice" className={className} role={title ? "img" : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="hs-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E9D3BC" />
          <stop offset="0.55" stopColor="#F4E3CF" />
          <stop offset="1" stopColor="#F8ECDD" />
        </linearGradient>
        <radialGradient id="hs-glow" cx="0.66" cy="0.66" r="0.5">
          <stop offset="0" stopColor="#FBE3BA" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FBE3BA" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-sun" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FCE7C2" />
          <stop offset="1" stopColor="#F1BF86" />
        </linearGradient>
        <linearGradient id="hs-mist" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFF8EE" stopOpacity="0" />
          <stop offset="0.5" stopColor="#FFF8EE" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF8EE" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hs-ground" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5B2A36" />
          <stop offset="1" stopColor={VINHO_ESCURO} />
        </linearGradient>
        <linearGradient id="hs-person" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5A2735" />
          <stop offset="1" stopColor="#2A0F17" />
        </linearGradient>
        <linearGradient id="hs-lens" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#FFF4E2" stopOpacity="0.85" />
          <stop offset="1" stopColor="#F3D2A4" stopOpacity="0.35" />
        </linearGradient>
        <Grain id="hs-grain" />
      </defs>

      <rect width="1600" height="900" fill="url(#hs-sky)" />
      <rect width="1600" height="900" fill="url(#hs-glow)" />
      <circle cx="1040" cy="455" r="105" fill="url(#hs-sun)" />

      {/* passarinhos */}
      <g fill="none" stroke="#7A5646" strokeWidth="2.4" strokeLinecap="round">
        <path d="M760 250 q10 -10 20 0 q10 -10 20 0" />
        <path d="M812 220 q7 -7 14 0 q7 -7 14 0" />
        <path d="M720 290 q6 -6 12 0 q6 -6 12 0" />
      </g>

      {/* serras */}
      <path d="M0 560 L120 500 L230 540 L360 450 L470 520 L600 440 L720 510 L860 430 L1000 520 L1120 470 L1260 540 L1400 470 L1600 530 L1600 900 L0 900 Z" fill="#CDB49C" opacity="0.75" />
      <rect y="470" width="1600" height="140" fill="url(#hs-mist)" />
      <path d="M0 620 C140 560 260 600 380 560 C520 512 640 600 780 570 C920 540 1040 610 1180 590 C1320 570 1460 610 1600 580 L1600 900 L0 900 Z" fill="#A9866D" />
      <rect y="560" width="1600" height="120" fill="url(#hs-mist)" opacity="0.7" />
      <path d="M0 690 C160 650 300 680 460 660 C620 640 760 700 940 680 C1120 660 1300 700 1600 670 L1600 900 L0 900 Z" fill="#87604C" />
      <Pines y={705} color="#6E4639" seed={3} h={60} />
      <path d="M0 760 C200 730 380 760 560 745 C760 728 980 770 1200 752 C1380 738 1500 760 1600 750 L1600 900 L0 900 Z" fill="url(#hs-ground)" />
      <Pines y={775} color="#3F1822" seed={11} h={95} to={900} />

      {/* samambaias no canto */}
      <g fill={VINHO_ESCURO}>
        <path d="M-20 900 C40 820 120 770 230 750 C150 790 90 840 60 900 Z" />
        <path d="M60 900 C110 840 190 800 300 800 C220 830 160 860 140 900 Z" opacity="0.85" />
        <path d="M-30 820 C30 780 90 700 120 620 C110 720 70 790 10 850 Z" opacity="0.9" />
      </g>

      {/* modelo */}
      <g transform="translate(960 100)">
        <path d={WOMAN} fill="url(#hs-person)" />
        {/* luz de contorno do pôr do sol */}
        <path
          d="M232 438 C226 426 226 420 234 414 C236 408 236 404 230 400 C218 398 204 396 200 388 C198 380 204 372 212 362 C228 342 246 326 254 316 C250 300 246 286 250 268 C256 230 266 200 290 176 C330 132 400 118 460 132"
          fill="none"
          stroke={GOLD}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* mecha de cabelo */}
        <path d="M470 150 C540 190 560 280 548 380 C540 450 556 520 590 600" fill="none" stroke="#6B3342" strokeWidth="3" opacity="0.6" />
        {/* óculos: lente, aro dourado e haste até a orelha */}
        <path d="M232 292 C240 288 258 286 266 288 C270 304 270 330 266 344 C256 348 242 348 234 344 C228 328 228 306 232 292 Z" fill="url(#hs-lens)" stroke={GOLD} strokeWidth="4.5" />
        <path d="M266 300 L430 296 C440 296 446 304 446 314" fill="none" stroke={GOLD} strokeWidth="4.5" strokeLinecap="round" />
      </g>

      <BrandSignature x={1290} y={96} scale={1} light={false} />
      <rect width="1600" height="900" filter="url(#hs-grain)" />
    </svg>
  );
}

/** Litoral ao pôr do sol, modelo de óculos de sol. */
export function SunScene({ className, title = "Ilustração: homem de óculos de sol diante do mar ao pôr do sol, com a marca Óticas Olhar Fino" }: SceneProps) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMinYMid slice" className={className} role={title ? "img" : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="ss-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E7C7A6" />
          <stop offset="0.6" stopColor="#F4D9B8" />
          <stop offset="1" stopColor="#F9E7CE" />
        </linearGradient>
        <linearGradient id="ss-sun" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FDEBC8" />
          <stop offset="1" stopColor="#EFAE72" />
        </linearGradient>
        <linearGradient id="ss-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8FA3A3" />
          <stop offset="1" stopColor="#5E7778" />
        </linearGradient>
        <linearGradient id="ss-person" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4F2230" />
          <stop offset="1" stopColor="#240C13" />
        </linearGradient>
        <linearGradient id="ss-lens" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#4B3A35" />
          <stop offset="0.45" stopColor="#1E1614" />
          <stop offset="0.6" stopColor="#F2B57A" stopOpacity="0.9" />
          <stop offset="0.7" stopColor="#1E1614" />
        </linearGradient>
        <Grain id="ss-grain" />
      </defs>
      <rect width="1600" height="900" fill="url(#ss-sky)" />
      <circle cx="1060" cy="540" r="150" fill="url(#ss-sun)" />
      <g fill="none" stroke="#8C6450" strokeWidth="2.4" strokeLinecap="round">
        <path d="M1240 240 q10 -10 20 0 q10 -10 20 0" />
        <path d="M1290 210 q7 -7 14 0 q7 -7 14 0" />
      </g>
      {/* morros ao longe */}
      <path d="M700 560 C780 500 860 520 920 545 C1000 500 1080 520 1140 556 L1140 580 L700 580 Z" fill="#B9977D" opacity="0.8" />
      <path d="M1300 570 C1380 520 1480 520 1600 540 L1600 580 L1300 580 Z" fill="#B9977D" opacity="0.7" />
      {/* mar com reflexo do sol */}
      <rect y="575" width="1600" height="200" fill="url(#ss-sea)" />
      <g fill="#FCE3BC" opacity="0.8">
        <rect x="990" y="590" width="140" height="5" rx="2.5" />
        <rect x="1010" y="612" width="100" height="4" rx="2" />
        <rect x="1000" y="634" width="120" height="4" rx="2" opacity="0.7" />
        <rect x="1030" y="660" width="60" height="4" rx="2" opacity="0.6" />
      </g>
      <g stroke="#EAD8BF" strokeWidth="2" opacity="0.5">
        <path d="M200 640 h120 M480 690 h90 M760 620 h70 M1300 650 h110 M1420 700 h80" />
      </g>
      {/* areia */}
      <path d="M0 760 C220 730 420 748 640 740 C900 730 1180 760 1600 735 L1600 900 L0 900 Z" fill="#D9C2A5" />
      <path d="M0 820 C300 800 560 820 860 812 C1160 804 1400 830 1600 815 L1600 900 L0 900 Z" fill="#C8AC8B" />
      {/* folhagem de restinga à direita */}
      <g fill="#5C3A2E">
        <path d="M1600 900 C1540 800 1470 760 1380 740 C1460 790 1510 840 1530 900 Z" />
        <path d="M1600 760 C1560 700 1530 640 1520 560 C1550 640 1580 690 1620 720 Z" />
        <path d="M1500 900 C1470 830 1420 800 1350 790 C1410 820 1450 860 1460 900 Z" opacity="0.8" />
      </g>
      {/* modelo, virado para o mar */}
      <g transform="translate(700 110) scale(-1 1)">
        <path d={MAN} fill="url(#ss-person)" />
        <path
          d="M230 438 C224 426 224 420 232 414 C234 408 234 404 228 400 C214 398 198 396 194 386 C192 378 198 370 206 360 C222 340 240 324 248 314 C244 298 240 284 244 266 C250 232 258 206 278 186"
          fill="none"
          stroke={GOLD}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path d="M222 290 C236 284 262 282 272 286 C278 304 278 332 272 350 C258 354 238 354 226 348 C218 330 218 306 222 290 Z" fill="url(#ss-lens)" stroke={GOLD} strokeWidth="5" />
        <path d="M272 298 L428 292 C440 292 448 302 448 314" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
      </g>
      <BrandSignature x={70} y={130} scale={1.1} light={false} />
      <rect width="1600" height="900" filter="url(#ss-grain)" />
    </svg>
  );
}

/** Contorno de óculos em traço dourado, decorativo. */
export function GlassesOutline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 160" className={className} aria-hidden="true">
      <g fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M40 70 C40 36 70 24 112 26 C150 28 166 44 164 80 C162 118 138 138 102 138 C64 138 40 112 40 70 Z" />
        <path d="M360 70 C360 36 330 24 288 26 C250 28 234 44 236 80 C238 118 262 138 298 138 C336 138 360 112 360 70 Z" />
        <path d="M164 58 C182 46 218 46 236 58" />
        <path d="M42 56 L4 44 M358 56 L396 44" />
      </g>
      <path d="M62 56 C76 40 98 36 118 38" fill="none" stroke={MARFIM} strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Lago e montanhas desfocados, nítidos só dentro das lentes de um óculos.
 * Usada no guia de lentes: "enxergar bem".
 */
export function ClarityScene({ className, title = "Ilustração: paisagem de lago desfocada, nítida dentro das lentes de um óculos com a marca Olhar Fino" }: SceneProps) {
  const landscape = (
    <>
      <rect width="1600" height="900" fill="url(#cs-sky)" />
      <circle cx="1210" cy="250" r="70" fill="#F9E2B6" />
      <path d="M0 520 L160 380 L260 450 L420 300 L560 430 L700 340 L860 470 L1000 330 L1160 450 L1300 360 L1460 460 L1600 400 L1600 560 L0 560 Z" fill="#A98A75" />
      <path d="M420 300 L470 345 L440 340 L420 360 L400 336 L380 340 Z M1000 330 L1046 372 L1020 368 L1000 386 L982 366 L958 370 Z" fill={MARFIM} opacity="0.9" />
      <path d="M0 560 C200 520 380 540 600 530 C820 520 1040 548 1260 534 C1420 524 1520 540 1600 536 L1600 600 L0 600 Z" fill="#6F7D5F" />
      <Pines y={580} color="#4E5B41" seed={5} h={70} />
      <rect y="600" width="1600" height="300" fill="url(#cs-lake)" />
      <path d="M0 600 L160 720 L260 670 L420 780 L560 690 L700 750 L860 660 L1000 760 L1160 680 L1300 740 L1460 670 L1600 710 L1600 600 Z" fill="#A98A75" opacity="0.35" />
      <g stroke={MARFIM} strokeWidth="3" opacity="0.4">
        <path d="M180 700 h140 M600 760 h110 M980 720 h160 M1320 800 h120" />
      </g>
    </>
  );
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={className} role={title ? "img" : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="cs-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#DCCBB8" />
          <stop offset="1" stopColor="#F5EBDD" />
        </linearGradient>
        <linearGradient id="cs-lake" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8E9E98" />
          <stop offset="1" stopColor="#5D6E6A" />
        </linearGradient>
        <filter id="cs-blur" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <clipPath id="cs-lenses">
          <path d="M520 360 C520 280 590 250 690 254 C770 258 790 300 788 380 C786 470 730 520 650 520 C566 520 520 460 520 360 Z" />
          <path d="M1080 360 C1080 280 1010 250 910 254 C830 258 810 300 812 380 C814 470 870 520 950 520 C1034 520 1080 460 1080 360 Z" />
        </clipPath>
        <Grain id="cs-grain" />
      </defs>
      <g filter="url(#cs-blur)">{landscape}</g>
      <rect width="1600" height="900" fill={MARFIM} opacity="0.18" />
      <g clipPath="url(#cs-lenses)">{landscape}</g>
      {/* armação */}
      <g fill="none" stroke={VINHO} strokeWidth="16" strokeLinejoin="round">
        <path d="M520 360 C520 280 590 250 690 254 C770 258 790 300 788 380 C786 470 730 520 650 520 C566 520 520 460 520 360 Z" />
        <path d="M1080 360 C1080 280 1010 250 910 254 C830 258 810 300 812 380 C814 470 870 520 950 520 C1034 520 1080 460 1080 360 Z" />
        <path d="M788 330 C796 310 804 310 812 330" strokeWidth="12" />
        <path d="M522 330 L380 300" strokeWidth="12" strokeLinecap="round" />
        <path d="M1078 330 L1220 300" strokeWidth="12" strokeLinecap="round" />
      </g>
      <path d="M560 300 C590 276 640 268 680 272" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
      <path d="M1040 300 C1010 276 960 268 920 272" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
      <circle cx="800" cy="335" r="3" fill={GOLD} />
      <BrandSignature x={660} y={600} scale={1.5} light={false} />
      <rect width="1600" height="900" filter="url(#cs-grain)" />
    </svg>
  );
}
