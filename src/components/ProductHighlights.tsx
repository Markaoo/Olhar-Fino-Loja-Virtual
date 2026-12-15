import { MATERIAL_LABEL, SHAPE_LABEL, swatchBackground, type FrameShape, type Material, type Product } from "@/lib/catalog";
import { ProductPhoto } from "./ProductPhoto";
import { Spin360, type SpinColor } from "./Spin360";
import styles from "./ProductHighlights.module.css";

/*
 * Qualidades do produto, na página de compra.
 * Só afirmações verdadeiras: o que se vê na peça (details.features, por armação,
 * no banco), características gerais do material e do formato, e serviços que a
 * loja já presta. Nada de garantia, prazo de entrega ou proteção UV sem
 * confirmação do dono. Frete grátis confirmado em 07/12/2026.
 */

const MATERIAL: Record<Material, { headline: string; text: string; card: { title: string; text: string } }> = {
  acetato: {
    headline: "encorpado e duradouro",
    text: "O material preferido das boas óticas: confortável no rosto, com brilho bonito e presença na medida.",
    card: { title: "Cor que não descasca", text: "No acetato a cor faz parte da própria peça. Não é pintura por cima." },
  },
  nylon: {
    headline: "leve e confortável",
    text: "Leve para usar o dia inteiro e flexível para o dia a dia, sem apertar nem pesar no nariz.",
    card: { title: "Leve no rosto", text: "O nylon é mais leve que o acetato comum e aguenta bem o uso diário." },
  },
  metal: {
    headline: "fino e elegante",
    text: "Estrutura delicada que quase some no rosto, com acabamento que combina com qualquer estilo.",
    card: { title: "Estrutura fina", text: "Metal leve e resistente, com perfil fino e acabamento metálico." },
  },
  misto: {
    headline: "leveza com presença",
    text: "A parte de cima marca o olhar e o metal deixa o conjunto leve. O melhor dos dois materiais.",
    card: { title: "Dois materiais", text: "Acetato onde aparece, metal onde precisa ser leve e firme." },
  },
};

const SHAPE_TEXT: Record<FrameShape, string> = {
  gatinho: "As pontas erguidas levantam o olhar e valorizam o rosto.",
  quadrado: "Linhas retas que dão estrutura e equilibram rostos arredondados.",
  retangular: "Linhas alongadas e discretas, boas para o trabalho e o dia a dia.",
  redondo: "Curvas suaves que deixam o visual leve e equilibram traços marcados.",
  oval: "Curvas versáteis, que combinam com quase todo tipo de rosto.",
};

const SERVICES = [
  { label: "Montadas na loja", icon: "M14.5 5.5l4 4-9 9H5.5v-4z M12.5 7.5l4 4" },
  { label: "Receita conferida", icon: "M7 3h7l4 4v14H7z M14 3v4h4 M10 13l2 2 3-4" },
  { label: "Frete grátis", icon: "M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" },
  { label: "Pix ou cartão", icon: "M3 7h18v11H3z M3 11h18 M7 15h4" },
];

/* Ícone de cada ocasião (as palavras usadas no cadastro). */
const OCCASION_ICON: Record<string, string> = {
  trabalho: "M4 8h16v11H4z M9 8V5h6v3 M4 13h16",
  escritório: "M4 8h16v11H4z M9 8V5h6v3 M4 13h16",
  reuniões: "M8 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M16 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M3 19c0-3 2.2-5 5-5s5 2 5 5 M11 19c0-3 2.2-5 5-5s5 2 5 5",
  estudos: "M3 6c3-1 6-1 9 1 3-2 6-2 9-1v12c-3-1-6-1-9 1-3-2-6-2-9-1z M12 7v12",
  faculdade: "M3 6c3-1 6-1 9 1 3-2 6-2 9-1v12c-3-1-6-1-9 1-3-2-6-2-9-1z M12 7v12",
  "dia a dia": "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6l1.4 1.4 M17 17l1.4 1.4 M5.6 18.4L7 17 M17 7l1.4-1.4",
  passeio: "M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  encontros: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  jantar: "M7 3v8 M5 3v4a2 2 0 0 0 4 0V3 M7 11v10 M17 3c-2 2-2 6 0 8v10",
  noite: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  eventos: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z",
  criativo: "M4 20l4-1 11-11-3-3L5 16z M14 7l3 3",
  praia: "M3 18c2 0 2-1.5 4.5-1.5S10 18 12 18s2-1.5 4.5-1.5S19 18 21 18 M12 13a5 5 0 0 1 5-5 M12 13a5 5 0 0 0-5-5 M12 13V5",
  viagem: "M3 13l7-1.5L14 4l2 .5-1.5 7L20 13l1 2-7-1-1.5 5H11l.3-5L5 15z",
  dirigir: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M3.5 10.5L10 12 M14 12l6.5-1.5 M12 14v7",
  esporte: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9 M12 3C9.5 5.5 8.5 8.5 8.5 12s1 6.5 3.5 9",
  "fim de semana": "M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4",
};
const OCCASION_FALLBACK = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 8v4l3 2";

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICON = {
  detail: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z",
  material: "M12 3l7 4v10l-7 4-7-4V7z M12 3v18 M5 7l7 4 7-4",
  lens: "M4 12c0-4 3-7 8-7s8 3 8 7-3 7-8 7-8-3-8-7z M8 9.5c1-1.3 2.4-2 4-2",
  sun: "M12 4v2 M12 18v2 M4 12h2 M18 12h2 M6.3 6.3l1.4 1.4 M16.3 16.3l1.4 1.4 M6.3 17.7l1.4-1.4 M16.3 7.7l1.4-1.4 M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  shape: "M3 11c0-2.5 2-4 4.5-4S12 8.5 12 11s-2 4-4.5 4S3 13.5 3 11z M12 11c0-2.5 2-4 4.5-4S21 8.5 21 11s-2 4-4.5 4S12 13.5 12 11z",
};

type Card = { eyebrow: string; title: string; text: string; icon?: string; swatch?: { color: string; bg: string }; extra?: string };

export function ProductHighlights({ product }: { product: Product }) {
  const material = MATERIAL[product.material];
  const variant = product.variants[0];
  const isSun = product.category === "sol";
  const details = product.details;
  const features = details?.features ?? [];
  const m = product.measurements;
  const spin: SpinColor[] = product.variants
    .filter((v) => (v.spin?.length ?? 0) >= 3)
    .map((v) => ({ id: v.id, name: v.colorName, swatch: v.swatch, swatchBg: swatchBackground(v), frames: v.spin! }));

  /* Dois detalhes desta armação; sem cadastro, material e lente no lugar. */
  const detailCards: Card[] = [
    features[0]
      ? { eyebrow: "Detalhe", ...features[0], icon: ICON.detail }
      : { eyebrow: "Material", ...material.card, icon: ICON.material },
    features[1]
      ? { eyebrow: "Detalhe", ...features[1], icon: ICON.detail }
      : isSun
        ? { eyebrow: "Pronto para usar", title: "Lentes solares inclusas", text: "Quer com grau? Fale com a gente no WhatsApp.", icon: ICON.sun }
        : { eyebrow: "Com o seu grau", title: "Lentes na medida", text: "Escolha a lente certa para a sua receita e receba os óculos prontos.", icon: ICON.lens },
  ];
  const cards: Card[] = [
    detailCards[0],
    { eyebrow: "Formato", title: SHAPE_LABEL[product.shape], text: SHAPE_TEXT[product.shape], icon: ICON.shape, extra: m ? `${m.lens} ▢ ${m.bridge} · haste ${m.temple} mm` : undefined },
    detailCards[1],
    {
      eyebrow: product.variants.length > 1 ? `Cor · ${product.variants.length} opções` : "Cor",
      title: variant.colorName,
      text: "Foto real, tirada na nossa loja: a cor que você vê é a que chega.",
      swatch: { color: variant.swatch, bg: swatchBackground(variant) },
    },
  ];

  return (
    <section className={`tema-fixo ${styles.band}`} aria-labelledby="qualidades">
      <div className={styles.copy}>
        <div className={styles.copyInner}>
          <p className={styles.kicker}>
            {SHAPE_LABEL[product.shape]} · {MATERIAL_LABEL[product.material]}
            {details?.brand ? ` · ${details.brand}` : ""}
          </p>
          <h2 id="qualidades" className={styles.title}>
            {product.name}, <strong>{material.headline}</strong>
          </h2>
          <p className={styles.text}>{material.text}</p>
          <ul className={styles.services} aria-label="Incluso na sua compra">
            {SERVICES.map((s) => (
              <li key={s.label}>
                <Icon d={s.icon} />
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.stage}>
        <div className={styles.photo}>
          <ProductPhoto src={variant.images[1] ?? variant.images[0]} alt={`${product.name}, ${variant.colorName}`} shape={product.shape} color={variant.swatch} sizes="(max-width: 900px) 80vw, 420px" />
        </div>
        <ul className={styles.cards}>
          {cards.map((card, i) => (
            <li key={`${card.eyebrow}-${card.title}`} className={styles.card} data-pos={i}>
              <span className={styles.cardIcon} data-swatch={card.swatch ? "" : undefined} style={card.swatch ? { background: card.swatch.bg, borderColor: card.swatch.color } : undefined}>
                {card.icon && <Icon d={card.icon} />}
              </span>
              <span className={styles.cardBody}>
                <span className={styles.cardEyebrow}>{card.eyebrow}</span>
                <strong>{card.title}</strong>
                <small>{card.text}</small>
                {card.extra && <span className={styles.cardExtra}>{card.extra}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {spin.length > 0 && (
        <div className={styles.spinBlock}>
          <div className={styles.spinInner}>
            <Spin360 colors={spin} alt={`${product.name} em 360 graus`} measurements={product.measurements}>
              <div className={styles.spinHead}>
                <p className={styles.spinEyebrow}>Gire a armação</p>
                <h3 className={styles.spinTitle}>
                  {product.name} <em>em 360°</em>
                </h3>
                <p className={styles.spinText}>Fotos reais, tiradas em volta da armação na nossa loja. Arraste, use as setas ou toque duas vezes para ver de perto.</p>
              </div>
              {m && (
                <dl className={styles.measures}>
                  <div>
                    <dt>Lente</dt>
                    <dd>{m.lens} mm</dd>
                  </div>
                  <div>
                    <dt>Ponte</dt>
                    <dd>{m.bridge} mm</dd>
                  </div>
                  <div>
                    <dt>Haste</dt>
                    <dd>{m.temple} mm</dd>
                  </div>
                </dl>
              )}
            </Spin360>
          </div>
        </div>
      )}

      {details && (
        <div className={styles.persona} aria-labelledby="personalidade">
          <span className={styles.personaWatermark} aria-hidden="true">
            {details.conveys.word}
          </span>
          <div className={styles.personaInner}>
            <div className={styles.personaLead}>
              <p className={styles.personaEyebrow} id="personalidade">
                Personalidade · {product.name}
              </p>
              <p className={styles.personaStatement}>
                Transmite <em>{details.conveys.word.toLowerCase()}</em>
              </p>
              <p className={styles.personaQuote}>{details.conveys.text}</p>
              {details.brand && <p className={styles.personaBrand}>Assinatura {details.brand}</p>}
            </div>
            <div className={styles.personaSide}>
              <div className={styles.personaBlock}>
                <h3 className={styles.personaLabel}>Para usar em</h3>
                <ul className={styles.occasions}>
                  {details.occasions.map((o) => (
                    <li key={o}>
                      <span className={styles.occasionIcon}>
                        <Icon d={OCCASION_ICON[o.toLowerCase()] ?? OCCASION_FALLBACK} />
                      </span>
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={styles.personaBlock}>
                <h3 className={styles.personaLabel}>Combina com</h3>
                <p className={styles.pairs}>{details.pairsWith}</p>
                <div className={styles.pairsSwatches} aria-hidden="true">
                  {product.variants.map((v) => (
                    <span key={v.id} style={{ background: swatchBackground(v) }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
