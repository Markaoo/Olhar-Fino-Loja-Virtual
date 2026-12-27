import type { Metadata } from "next";
import Link from "next/link";
import { ClarityScene } from "@/components/art/Scenes";
import { PrescriptionGuide } from "@/components/lens/PrescriptionGuide";
import { ProgressiveZones } from "@/components/lens/ProgressiveZones";
import { ThicknessVisualizer } from "@/components/lens/ThicknessVisualizer";
import { TreatmentDemo } from "@/components/lens/TreatmentDemo";
import { whatsappLink } from "@/lib/store";
import styles from "./lentes.module.css";

export const metadata: Metadata = {
  title: "Guia de lentes para óculos: espessura, multifocal e tratamentos",
  alternates: { canonical: "/lentes" },
  description: "Compare a espessura das lentes pelo seu grau, veja as zonas do multifocal, simule tratamentos e aprenda a ler a receita.",
};

const sections = [
  { id: "espessura", label: "Espessura" },
  { id: "multifocal", label: "Multifocal" },
  { id: "tratamentos", label: "Tratamentos" },
  { id: "receita", label: "Receita" },
  { id: "duvidas", label: "Dúvidas" },
];

const faq = [
  {
    q: "Basic, Plus ou Premium: qual a diferença?",
    a: "As três corrigem o mesmo grau. Muda o material: quanto maior o índice de refração, mais a lente desvia a luz e menos espessura precisa. A Basic é a resina comum; a Plus é fina; a Premium é a superfina e já vem com tratamento. A diferença aparece mais a partir de 2,00 a 3,00 de grau.",
  },
  {
    q: "Quanto tempo leva para acostumar com o multifocal?",
    a: "A maioria das pessoas se adapta em poucos dias a duas semanas. Campos mais amplos costumam encurtar a adaptação. Se algo incomodar, a equipe revisa a montagem com você.",
  },
  {
    q: "Filtro de luz azul é para todo mundo?",
    a: "É indicado para quem passa muitas horas em telas e sente cansaço visual. Ele já vem com antirreflexo. Para quem usa pouco o computador, o antirreflexo sozinho costuma bastar.",
  },
  {
    q: "A lente fotossensível escurece dentro do carro?",
    a: "Pouco. O para-brisa bloqueia boa parte do UV que ativa a lente. Para dirigir no sol, óculos de sol (de grau, se precisar) funcionam melhor.",
  },
  {
    q: "Minha receita tem 'Longe' e 'Perto'. Qual uso?",
    a: "Se a diferença entre as duas for a adição, a receita serve para multifocal. Mande uma foto pelo WhatsApp que a equipe confirma a lente certa.",
  },
];

export default function LensGuidePage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className="eyebrow">Guia de lentes</span>
            <h1>Enxergar bem começa pela lente certa</h1>
            <p>Ferramentas simples para entender o que muda em cada escolha. Mexa à vontade: nada aqui vai para o carrinho.</p>
            <nav aria-label="Seções do guia" className={styles.toc}>
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`}>
                  {s.label}
                </a>
              ))}
            </nav>
          </div>
          <div className={styles.heroFrame}>
            <ClarityScene className={styles.heroArt} />
          </div>
        </div>
      </section>

      <div className={`container ${styles.body}`}>
        <section id="espessura" className={styles.block} aria-labelledby="t-espessura">
          <div className={styles.text}>
            <span className="eyebrow">1 · Tipo de lente</span>
            <h2 id="t-espessura">Quanto a lente afina no seu grau?</h2>
            <p>
              Arraste o grau esférico da sua receita. Quanto maior o grau, mais grossa a lente comum fica: na miopia (−) a borda engrossa; na
              hipermetropia (+), o centro. Materiais de índice maior deixam a lente mais fina e mais leve.
            </p>
            <ul className={styles.facts}>
              <li>
                <strong>Basic:</strong> resina comum, boa até 2,00. Em grau alto fica grossa e pesada.
              </li>
              <li>
                <strong>Plus · fina:</strong> indicada de 2,00 a 4,00, bem mais discreta.
              </li>
              <li>
                <strong>Premium · superfina:</strong> a mais fina de todas, com tratamento incluso.
              </li>
            </ul>
          </div>
          <ThicknessVisualizer />
        </section>

        <section id="multifocal" className={styles.block} aria-labelledby="t-multifocal">
          <div className={styles.text}>
            <span className="eyebrow">2 · Multifocal</span>
            <h2 id="t-multifocal">Longe, meia distância e perto na mesma lente</h2>
            <p>
              A lente multifocal muda de grau aos poucos, de cima para baixo. Você olha pela parte de cima para longe, pelo corredor do meio para o
              computador e pela parte de baixo para ler. Escolha um campo e veja como as zonas mudam.
            </p>
          </div>
          <ProgressiveZones />
        </section>

        <section id="tratamentos" className={styles.block} aria-labelledby="t-tratamentos">
          <div className={styles.text}>
            <span className="eyebrow">3 · Tratamentos</span>
            <h2 id="t-tratamentos">O que cada tratamento faz</h2>
            <p>
              Tratamentos são camadas aplicadas na lente. Troque entre as opções para ver o efeito nos reflexos, na luz azul das telas e no sol. No
              fotossensível, use o controle de luz.
            </p>
          </div>
          <TreatmentDemo />
        </section>

        <section id="receita" className={styles.block} aria-labelledby="t-receita">
          <div className={styles.text}>
            <span className="eyebrow">4 · Receita</span>
            <h2 id="t-receita">Como ler a sua receita</h2>
            <p>
              Na hora de comprar, você pode digitar os valores da receita ou mandar uma foto depois. Toque em cada campo do exemplo para ver o que ele
              significa.
            </p>
          </div>
          <PrescriptionGuide />
        </section>

        <section id="duvidas" className={styles.faq} aria-labelledby="t-duvidas">
          <span className="eyebrow">Dúvidas sobre lentes</span>
          <h2 id="t-duvidas">Perguntas comuns</h2>
          <div className={styles.faqList}>
            {faq.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.cta} aria-label="Próximo passo">
          <h2>Pronto para escolher?</h2>
          <p>Escolha a armação e monte as lentes em poucos passos. A equipe confere tudo antes de produzir.</p>
          <div className={styles.ctaActions}>
            <Link href="/catalogo?categoria=grau" className="btn btn-light">
              Ver armações de grau
            </Link>
            <a className={`btn ${styles.ghost}`} href={whatsappLink("Olá! Quero ajuda para escolher minhas lentes.")} target="_blank" rel="noopener noreferrer">
              Tirar dúvida no WhatsApp
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
