import { swatchBackground, type FrameShape, type Material, type Product } from "@/lib/catalog";
import { ProductPhoto } from "./ProductPhoto";
import { Spin360, type SpinColor } from "./Spin360";
import styles from "./ProductHighlights.module.css";

/*
 * Qualidades do produto, na página de compra.
 * Só afirmações verdadeiras: características gerais do material e do formato
 * cadastrados, e serviços que a loja já presta. Nada de garantia, prazo de
 * entrega ou proteção UV sem confirmação do dono. Frete grátis confirmado em 07/12/2026.
 */

const MATERIAL: Record<Material, { headline: [string, string]; text: string; card: { title: string; text: string } }> = {
  acetato: {
    headline: ["Acetato", "encorpado e duradouro"],
    text: "O material preferido das boas óticas: confortável no rosto, com brilho bonito e presença na medida.",
    card: { title: "Cor que não descasca", text: "No acetato a cor faz parte da própria peça. Não é pintura por cima." },
  },
  nylon: {
    headline: ["Nylon", "leve e confortável"],
    text: "Leve para usar o dia inteiro e flexível para o dia a dia, sem apertar nem pesar no nariz.",
    card: { title: "Leve no rosto", text: "O nylon é mais leve que o acetato comum e aguenta bem o uso diário." },
  },
  metal: {
    headline: ["Metal", "fino e elegante"],
    text: "Estrutura delicada que quase some no rosto, com acabamento que combina com qualquer estilo.",
    card: { title: "Estrutura fina", text: "Metal leve e resistente, com perfil fino e acabamento metálico." },
  },
  misto: {
    headline: ["Metal e acetato", "leveza com presença"],
    text: "A parte de cima marca o olhar e o metal deixa o conjunto leve. O melhor dos dois materiais.",
    card: { title: "Dois materiais", text: "Acetato onde aparece, metal onde precisa ser leve e firme." },
  },
};

const SHAPE: Record<FrameShape, { title: string; text: string }> = {
  gatinho: { title: "Formato gatinho", text: "As pontas levemente erguidas levantam o olhar e valorizam o rosto." },
  quadrado: { title: "Formato quadrado", text: "Linhas retas que dão estrutura e equilibram rostos arredondados." },
  retangular: { title: "Formato retangular", text: "Linhas alongadas e discretas, boas para o trabalho e o dia a dia." },
  redondo: { title: "Formato redondo", text: "Curvas suaves que deixam o visual leve e equilibram traços marcados." },
  oval: { title: "Formato oval", text: "Curvas suaves e versáteis, que combinam com quase todo tipo de rosto." },
};

const SERVICES = [
  { label: "Montadas na loja", icon: <path d="M14.5 5.5l4 4-9 9H5.5v-4z M12.5 7.5l4 4" /> },
  { label: "Receita conferida", icon: <path d="M7 3h7l4 4v14H7z M14 3v4h4 M10 13l2 2 3-4" /> },
  { label: "Frete grátis", icon: <path d="M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" /> },
  { label: "Pix ou cartão", icon: <path d="M3 7h18v11H3z M3 11h18 M7 15h4" /> },
];

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function ProductHighlights({ product }: { product: Product }) {
  const material = MATERIAL[product.material];
  const shape = SHAPE[product.shape];
  const variant = product.variants[0];
  const isSun = product.category === "sol";
  const details = product.details;
  const spin: SpinColor[] = product.variants
    .filter((v) => (v.spin?.length ?? 0) >= 3)
    .map((v) => ({ id: v.id, name: v.colorName, swatch: v.swatch, swatchBg: swatchBackground(v), frames: v.spin! }));

  const cards = [
    { ...material.card, icon: <path d="M12 3l7 4v10l-7 4-7-4V7z M12 3v18 M5 7l7 4 7-4" /> },
    isSun
      ? { title: "Lentes solares inclusas", text: "Já vem pronto para usar. Quer com grau? Fale com a gente no WhatsApp.", icon: <path d="M12 4v2 M12 18v2 M4 12h2 M18 12h2 M6.3 6.3l1.4 1.4 M16.3 16.3l1.4 1.4 M6.3 17.7l1.4-1.4 M16.3 7.7l1.4-1.4 M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" /> }
      : { title: "Adicione lentes de grau", text: "Escolha a lente certa para a sua receita e receba os óculos prontos.", icon: <path d="M4 12c0-4 3-7 8-7s8 3 8 7-3 7-8 7-8-3-8-7z M8 9.5c1-1.3 2.4-2 4-2" /> },
    { ...shape, icon: <path d="M3 11c0-2.5 2-4 4.5-4S12 8.5 12 11s-2 4-4.5 4S3 13.5 3 11z M12 11c0-2.5 2-4 4.5-4S21 8.5 21 11s-2 4-4.5 4S12 13.5 12 11z" /> },
    { title: variant.colorName, text: "Foto real da armação, tirada na nossa loja. A cor que você vê é a que chega.", swatch: variant.swatch, swatchBg: swatchBackground(variant) },
  ];

  return (
    <section className={`tema-fixo ${styles.band}`} aria-labelledby="qualidades">
      <div className={styles.copy}>
        <div className={styles.copyInner}>
          <h2 id="qualidades" className={styles.title}>
            {material.headline[0]} <strong>{material.headline[1]}</strong>
          </h2>
          <p className={styles.text}>{material.text}</p>
          <ul className={styles.services} aria-label="Incluso na sua compra">
            {SERVICES.map((s) => (
              <li key={s.label}>
                <Icon>{s.icon}</Icon>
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
            <li key={card.title} className={styles.card} data-pos={i}>
              <span className={styles.cardIcon} style={"swatch" in card ? { background: card.swatchBg, borderColor: card.swatch } : undefined}>
                {"icon" in card && <Icon>{card.icon}</Icon>}
              </span>
              <span>
                <strong>{card.title}</strong>
                <small>{card.text}</small>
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
              {product.measurements && (
                <dl className={styles.measures}>
                  <div>
                    <dt>Lente</dt>
                    <dd>{product.measurements.lens} mm</dd>
                  </div>
                  <div>
                    <dt>Ponte</dt>
                    <dd>{product.measurements.bridge} mm</dd>
                  </div>
                  <div>
                    <dt>Haste</dt>
                    <dd>{product.measurements.temple} mm</dd>
                  </div>
                </dl>
              )}
            </Spin360>
          </div>
        </div>
      )}

      {details && (
        <div className={styles.persona} aria-labelledby="personalidade">
          <p className={styles.personaEyebrow} id="personalidade">
            Personalidade · {product.name}
            {details.brand ? ` · ${details.brand}` : ""}
          </p>
          <div className={styles.personaGrid}>
            <div className={styles.personaItem}>
              <span className={styles.personaLabel}>Transmite</span>
              <strong className={styles.personaWord}>{details.conveys.word}</strong>
              <p>{details.conveys.text}</p>
            </div>
            <div className={styles.personaItem}>
              <span className={styles.personaLabel}>Ocasiões</span>
              <ul className={styles.chips}>
                {details.occasions.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
            <div className={styles.personaItem}>
              <span className={styles.personaLabel}>Combina com</span>
              <p>{details.pairsWith}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
