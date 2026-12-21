"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product, Variant } from "@/lib/catalog";
import { addToCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import {
  emptyEye,
  findOption,
  lensUseLabel,
  multifocalFields,
  plainLenses,
  prescriptionLenses,
  prescriptionMethods,
  productionDays,
  readingPowers,
  treatmentPrice,
  treatments,
  useOptions,
  type EyeValues,
  type LensConfig,
  type Option,
  type PrescriptionData,
} from "@/lib/lenses";
import { freeLenses, productLensLines } from "@/lib/pricing";
import { checkPrescription } from "@/lib/prescription";
import { PROMO49, promo49Product } from "@/lib/promo49";
import { usePromo49Active } from "@/lib/usePromo49";
import { LensMore } from "./lens/LensMore";
import { PrescriptionGuide } from "./lens/PrescriptionGuide";
import { ProgressiveZones } from "./lens/ProgressiveZones";
import { ThicknessVisualizer } from "./lens/ThicknessVisualizer";
import { TreatmentDemo } from "./lens/TreatmentDemo";
import { whatsappLink } from "@/lib/store";
import styles from "./LensFlow.module.css";

type Step = "use" | "lens" | "field" | "treatment" | "plain" | "reading" | "method" | "form" | "summary";

function stepsFor(config: LensConfig): Step[] {
  switch (config.use) {
    case "grau": {
      const s: Step[] = ["use", "lens"];
      if (config.lensId === "multifocal") s.push("field");
      s.push("treatment", "method");
      if (config.prescriptionMethod === "digitar") s.push("form");
      s.push("summary");
      return s;
    }
    case "sem-grau":
      return ["use", "plain", "summary"];
    case "leitura":
      return ["use", "reading", "treatment", "summary"];
    case "armacao":
      return ["use", "summary"];
  }
}

const emptyPrescription: PrescriptionData = { od: { ...emptyEye }, oe: { ...emptyEye }, dp: "" };

export function LensFlow({ product, variant, open, onClose }: { product: Product; variant: Variant; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const promo49Active = usePromo49Active();
  const [config, setConfig] = useState<LensConfig>({ use: "grau" });
  const [step, setStep] = useState<Step>("use");
  const [prescription, setPrescription] = useState<PrescriptionData>(emptyPrescription);
  const [formErrors, setFormErrors] = useState<string[]>([]);

  const steps = useMemo(() => stepsFor(config), [config]);
  const index = Math.max(0, steps.indexOf(step));
  const isMultifocal = config.lensId === "multifocal";

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>("[data-step-title]")?.focus();
  }, [step]);

  if (!open) return null;

  const goNext = (next: LensConfig) => {
    const nextSteps = stepsFor(next);
    setConfig(next);
    setStep(nextSteps[nextSteps.indexOf(step) + 1] ?? "summary");
  };

  const goBack = () => {
    if (index === 0) onClose();
    else setStep(steps[index - 1]);
  };

  const lines = productLensLines(product, config);
  const free = freeLenses(product);
  // Oferta R$ 49: a armação sai por R$ 49 quando a lente é de grau.
  const offerFrame = promo49Active && promo49Product(product);
  const framePrice = offerFrame && config.use === "grau" ? PROMO49.frameCents : product.priceCents;
  const runningTotal = framePrice + lines.reduce((s, l) => s + l.priceCents, 0);
  const days = productionDays(config);

  const submitForm = () => {
    const check = checkPrescription(prescription, isMultifocal);
    const warnings = [...check.errors];
    // A Basic aceita qualquer grau (o cliente vê o aviso de espessura na escolha da lente).
    if (!warnings.length && config.lensId === "lente-plus" && check.maxAbsSphere > 6) {
      warnings.push("Seu grau passa de 6,00: a Plus ficaria grossa. Volte e escolha a Premium, ou fale com a gente no WhatsApp.");
    }
    if (!warnings.length && config.lensId === "lente-premium" && check.maxAbsSphere > 10) {
      warnings.push("Seu grau passa de 10,00. Fale com a gente no WhatsApp para indicarmos a lente certa.");
    }
    setFormErrors(warnings);
    if (!warnings.length) goNext({ ...config, prescription });
  };

  const add = () => {
    addToCart({ slug: product.slug, variantId: variant.id, config });
    onClose();
    router.push("/carrinho");
  };

  const choice = (option: Option, selected: boolean, onPick: () => void, extra?: string) => (
    <li key={option.id}>
      <button type="button" className={styles.card} data-selected={selected} onClick={onPick}>
        {option.badge && <span className={styles.badge}>{option.badge}</span>}
        <span className={styles.cardHead}>
          <span className={styles.cardTitle}>{option.title}</span>
          <span className={styles.cardPrice}>{free ? "Grátis no teste" : extra ?? (option.priceCents ? formatPrice(option.priceCents) : "Incluso")}</span>
        </span>
        <span className={styles.cardSub}>{option.subtitle}</span>
        <ul className={styles.bullets}>
          {option.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <span className={styles.days}>
          Pronta em {option.days[0]} a {option.days[1]} dias úteis
        </span>
      </button>
    </li>
  );

  const eyeRow = (eye: "od" | "oe", label: string) => {
    const values = prescription[eye];
    const set = (field: keyof EyeValues, value: string) =>
      setPrescription((p) => ({ ...p, [eye]: { ...p[eye], [field]: value } }));
    return (
      <tr>
        <th scope="row">{label}</th>
        {(["sphere", "cylinder", "axis"] as const).map((field) => (
          <td key={field}>
            <input
              inputMode={field === "axis" ? "numeric" : "decimal"}
              aria-label={`${label}, ${field === "sphere" ? "esférico" : field === "cylinder" ? "cilíndrico" : "eixo"}`}
              placeholder={field === "axis" ? "0–180" : "0,00"}
              value={values[field]}
              onChange={(e) => set(field, e.target.value)}
            />
          </td>
        ))}
        {isMultifocal && (
          <td>
            <input
              inputMode="decimal"
              aria-label={`${label}, adição`}
              placeholder="+0,00"
              value={values.addition}
              onChange={(e) => set("addition", e.target.value)}
            />
          </td>
        )}
      </tr>
    );
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={`Escolher lentes para ${product.name}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.top}>
          <button type="button" className={styles.iconBtn} onClick={goBack} aria-label={index === 0 ? "Fechar" : "Voltar"}>
            ‹
          </button>
          <div className={styles.progress} aria-hidden="true">
            <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
          </div>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>
        <p className={styles.trust}>
          A equipe confere a receita e a lente antes de produzir ·{" "}
          <a href="/lentes" target="_blank" rel="noopener noreferrer">
            Guia de lentes
          </a>
        </p>

        <div className={styles.body}>
          <p className={styles.stepCount}>
            Etapa {index + 1} de {steps.length}
          </p>

          {step === "use" && (
            <>
              <h2 data-step-title tabIndex={-1}>Como você vai usar seus óculos?</h2>
              <ul className={styles.list}>
                {useOptions.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      className={`${styles.card} ${styles.cardRow}`}
                      data-selected={config.use === u.id}
                      onClick={() => goNext({ use: u.id, prescription: undefined })}
                    >
                      {u.badge && <span className={styles.badge}>{u.badge}</span>}
                      <span className={styles.rowText}>
                        <span className={styles.cardTitle}>{u.title}</span>
                        <span className={styles.cardSub}>{u.subtitle}</span>
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {step === "lens" && (
            <>
              <h2 data-step-title tabIndex={-1}>Qual lente combina com a sua receita?</h2>
              <p className={styles.hint}>Escolha pelo maior grau da receita. Na dúvida, a gente ajuda no WhatsApp.</p>
              <LensMore title="Compare a espessura de cada lente">
                <ThicknessVisualizer compact />
              </LensMore>
              <ul className={styles.list}>
                {prescriptionLenses.map((o) =>
                  choice(o, config.lensId === o.id, () => goNext({ ...config, lensId: o.id, fieldId: o.id === "multifocal" ? config.fieldId : undefined }), o.id === "multifocal" ? `a partir de ${formatPrice(o.priceCents)}` : undefined),
                )}
              </ul>
            </>
          )}

          {step === "field" && (
            <>
              <h2 data-step-title tabIndex={-1}>Qual campo de visão você quer?</h2>
              <p className={styles.hint}>Quanto maior o campo, menos embaçado nas laterais da lente.</p>
              <LensMore title="Veja as zonas de visão de cada campo" open>
                <ProgressiveZones compact initial={config.fieldId ?? "campo-amplo"} />
              </LensMore>
              <ul className={styles.list}>
                {multifocalFields.map((o) => choice(o, config.fieldId === o.id, () => goNext({ ...config, fieldId: o.id }), o.priceCents ? `+ ${formatPrice(o.priceCents)}` : "Incluso"))}
              </ul>
            </>
          )}

          {step === "treatment" && (
            <>
              <h2 data-step-title tabIndex={-1}>Quer algum tratamento na lente?</h2>
              <LensMore title="Simule a diferença de cada tratamento">
                <TreatmentDemo compact />
              </LensMore>
              {findOption(config.lensId)?.includesTreatment && (
                <p className={styles.hint}>
                  A lente {findOption(config.lensId)?.title.split(" ·")[0]} já inclui o tratamento: antirreflexo ou luz azul saem sem custo.
                </p>
              )}
              <ul className={styles.list}>
                {treatments.map((o) => {
                  const price = treatmentPrice(config.lensId, o);
                  return choice(o, config.treatmentId === o.id, () => goNext({ ...config, treatmentId: o.id }), price ? `+ ${formatPrice(price)}` : "Incluso");
                })}
              </ul>
            </>
          )}

          {step === "plain" && (
            <>
              <h2 data-step-title tabIndex={-1}>Qual proteção você quer?</h2>
              <p className={styles.hint}>Lentes sem correção de grau.</p>
              <ul className={styles.list}>{plainLenses.map((o) => choice(o, config.lensId === o.id, () => goNext({ ...config, lensId: o.id })))}</ul>
            </>
          )}

          {step === "reading" && (
            <>
              <h2 data-step-title tabIndex={-1}>Qual o grau para leitura?</h2>
              <p className={styles.hint}>Costuma vir escrito na haste dos óculos de leitura que você já usa.</p>
              <div className={styles.powers}>
                {readingPowers.map((p) => (
                  <button key={p} type="button" data-selected={config.readingPower === p} onClick={() => goNext({ ...config, readingPower: p })}>
                    {p}
                  </button>
                ))}
              </div>
              <a className={styles.help} href={whatsappLink("Olá! Não sei qual grau de leitura escolher.")} target="_blank" rel="noopener noreferrer">
                Não sabe o grau? Fale com a gente
              </a>
            </>
          )}

          {step === "method" && (
            <>
              <h2 data-step-title tabIndex={-1}>Como vai mandar sua receita?</h2>
              <p className={styles.hint}>Pode ser agora ou depois do pedido. A equipe confere antes de fazer as lentes.</p>
              <ul className={styles.list}>
                {prescriptionMethods.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      className={`${styles.card} ${styles.cardRow}`}
                      data-selected={config.prescriptionMethod === m.id}
                      onClick={() => goNext({ ...config, prescriptionMethod: m.id, prescription: m.id === "digitar" ? config.prescription : undefined })}
                    >
                      <span className={styles.rowText}>
                        <span className={styles.cardTitle}>{m.title}</span>
                        <span className={styles.cardSub}>{m.subtitle}</span>
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className={styles.note}>Envio de foto ou PDF da receita pelo site entra numa próxima etapa.</p>
            </>
          )}

          {step === "form" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitForm();
              }}
            >
              <h2 data-step-title tabIndex={-1}>Dados da receita</h2>
              <p className={styles.hint}>Copie como está no papel, com o sinal de + ou −. Deixe em branco o que não tiver.</p>
              <LensMore title="Como ler a sua receita">
                <PrescriptionGuide compact />
              </LensMore>
              <div className={styles.tableWrap}>
                <table className={styles.rx}>
                  <thead>
                    <tr>
                      <th />
                      <th scope="col">Esférico</th>
                      <th scope="col">Cilíndrico</th>
                      <th scope="col">Eixo</th>
                      {isMultifocal && <th scope="col">Adição</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {eyeRow("od", "OD (direito)")}
                    {eyeRow("oe", "OE (esquerdo)")}
                  </tbody>
                </table>
              </div>
              <label className={styles.dp}>
                <span>
                  Distância pupilar (DP), em mm {isMultifocal ? "· importante no multifocal" : "· opcional"}
                </span>
                <input inputMode="decimal" placeholder="Ex.: 62" value={prescription.dp} onChange={(e) => setPrescription((p) => ({ ...p, dp: e.target.value }))} />
              </label>
              <p className={styles.note}>Não sabe a DP? A equipe orienta pelo WhatsApp como medir.</p>
              {formErrors.length > 0 && (
                <ul className={styles.errors} role="alert">
                  {formErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              )}
              <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                Confirmar receita e continuar
              </button>
            </form>
          )}

          {step === "summary" && (
            <>
              <h2 data-step-title tabIndex={-1}>Confira seu pedido</h2>
              <dl className={styles.summary}>
                <div>
                  <dt>
                    {product.name} · {variant.colorName}
                  </dt>
                  <dd>
                    {framePrice !== product.priceCents ? (
                      <>
                        <s>{formatPrice(product.priceCents)}</s> {formatPrice(framePrice)}
                      </>
                    ) : (
                      formatPrice(product.priceCents)
                    )}
                  </dd>
                </div>
                {offerFrame && config.use !== "grau" && (
                  <div>
                    <dt className={styles.muted}>O preço de {formatPrice(PROMO49.frameCents)} da oferta vale com lente de grau.</dt>
                    <dd />
                  </div>
                )}
                {config.use === "armacao" && (
                  <div>
                    <dt className={styles.muted}>{lensUseLabel("armacao")}</dt>
                    <dd />
                  </div>
                )}
                {lines.map((l) => (
                  <div key={l.label}>
                    <dt>{l.label}</dt>
                    <dd>{l.priceCents ? formatPrice(l.priceCents) : "Incluso"}</dd>
                  </div>
                ))}
                {config.use === "grau" && (
                  <div>
                    <dt className={styles.muted}>Receita: {prescriptionMethods.find((m) => m.id === config.prescriptionMethod)?.summary}</dt>
                    <dd />
                  </div>
                )}
                <div className={styles.total}>
                  <dt>Total</dt>
                  <dd>{formatPrice(runningTotal)}</dd>
                </div>
              </dl>
              {days && (
                <p className={styles.hint}>
                  Lentes prontas em {days[0]} a {days[1]} dias úteis depois da receita conferida.
                </p>
              )}
              <button type="button" className="btn btn-primary" style={{ width: "100%" }} onClick={add}>
                Adicionar ao carrinho
              </button>
            </>
          )}
        </div>

        {step !== "summary" && (
          <footer className={styles.footer}>
            <span>Até aqui</span>
            <strong>{formatPrice(runningTotal)}</strong>
          </footer>
        )}
      </div>
    </div>
  );
}
