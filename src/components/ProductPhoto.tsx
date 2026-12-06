import Image from "next/image";
import type { FrameShape } from "@/lib/catalog";
import { FramePlaceholder } from "./FramePlaceholder";
import styles from "./ProductPhoto.module.css";

/** Foto quadrada da armação, ou o contorno quando ainda não há foto. */
export function ProductPhoto({
  src,
  alt,
  shape,
  color,
  sizes = "(max-width: 700px) 50vw, 300px",
  priority = false,
}: {
  src?: string;
  alt: string;
  shape: FrameShape;
  color?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!src) return <FramePlaceholder shape={shape} color={color} label={alt} />;
  return (
    <div className={styles.box}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={styles.img} />
    </div>
  );
}
