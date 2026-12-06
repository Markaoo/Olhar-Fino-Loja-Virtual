import styles from "./LensGuide.module.css";

/** Painel "saiba mais" recolhível, usado dentro do fluxo de lentes. */
export function LensMore({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className={styles.more} open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
