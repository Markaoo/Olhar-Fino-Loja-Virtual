"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { formatPrice } from "@/lib/format";
import type { TryOnFrame } from "@/lib/tryon";
import styles from "./TryOn.module.css";

/*
 * Provador virtual. O rosto é acompanhado no próprio aparelho (MediaPipe Face
 * Landmarker, arquivos servidos pelo site). Nenhuma imagem sai do navegador.
 * A armação é a frente recortada da foto real, encaixada pelos centros das
 * lentes sobre as pupilas, no tamanho calculado em milímetros.
 */

type Status = "idle" | "loading" | "camera" | "photo" | "error";

interface Pose {
  x: number;
  y: number;
  roll: number;
  /** pixels por milímetro no rosto */
  ppm: number;
  /** encurtamento horizontal quando a cabeça gira */
  squash: number;
  /** deslocamento lateral da frente da armação quando a cabeça gira (px) */
  shift: number;
}

const IRIS_MM = 11.7; // diâmetro médio da íris, quase igual em todos os adultos
const AVERAGE_PD_MM = 63; // distância média entre pupilas, se a íris não der uma leitura confiável
const DROP_MM = 1.5; // a pupila costuma ficar um pouco acima do centro da lente
const SMOOTH = 0.45;
const MAX_PHOTO = 1600;

function computePose(lm: NormalizedLandmark[], w: number, h: number, matrix?: number[]): Pose | null {
  if (lm.length < 478) return null;
  const p = (i: number) => ({ x: lm[i].x * w, y: lm[i].y * h });
  const dist = (a: number, b: number) => Math.hypot(p(a).x - p(b).x, p(a).y - p(b).y);
  const right = p(468); // pupila direita de quem usa (à esquerda na imagem)
  const left = p(473);
  const dx = left.x - right.x;
  const dy = left.y - right.y;
  const eyeDist = Math.hypot(dx, dy);
  if (eyeDist < 8) return null;

  const yaw = matrix ? Math.atan2(matrix[8], matrix[10]) : 0;
  const squash = Math.max(Math.cos(yaw), 0.5);
  const iris = Math.max((dist(469, 471) + dist(474, 476)) / 2, (dist(470, 472) + dist(475, 477)) / 2);
  let ppm = iris / IRIS_MM;
  const pd = eyeDist / squash / ppm;
  if (!(pd > 52 && pd < 74)) ppm = eyeDist / squash / AVERAGE_PD_MM;

  const mid = { x: (right.x + left.x) / 2, y: (right.y + left.y) / 2 };
  const nose = p(1);
  // Ponta do nariz projetada no eixo dos olhos: mostra o giro da cabeça. A frente da
  // armação fica à frente dos olhos e acompanha parte desse deslocamento.
  const along = ((nose.x - mid.x) * dx + (nose.y - mid.y) * dy) / eyeDist;
  return { x: mid.x, y: mid.y, roll: Math.atan2(dy, dx), ppm, squash, shift: along * 0.35 };
}

function smooth(prev: Pose | null, next: Pose): Pose {
  if (!prev) return next;
  const mix = (a: number, b: number) => a + (b - a) * SMOOTH;
  return {
    x: mix(prev.x, next.x),
    y: mix(prev.y, next.y),
    roll: mix(prev.roll, next.roll),
    ppm: prev.ppm + (next.ppm - prev.ppm) * 0.12, // o tamanho muda devagar: some o "pulsar"
    squash: mix(prev.squash, next.squash),
    shift: mix(prev.shift, next.shift),
  };
}

function drawFrame(ctx: CanvasRenderingContext2D, img: HTMLImageElement, frame: TryOnFrame, pose: Pose) {
  const [a, b] = frame.asset.lenses;
  const assetDist = Math.hypot(b.x - a.x, b.y - a.y);
  const scale = (frame.centerDistanceMm * pose.ppm) / assetDist;
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.roll);
  ctx.translate(pose.shift, DROP_MM * pose.ppm);
  ctx.scale(scale * pose.squash, scale);
  ctx.rotate(-Math.atan2(b.y - a.y, b.x - a.x));
  ctx.drawImage(img, -(a.x + b.x) / 2, -(a.y + b.y) / 2);
  ctx.restore();
}

function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "A câmera não foi liberada. Libere o acesso nas configurações do navegador ou use uma foto.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "Não encontramos uma câmera neste aparelho. Você pode usar uma foto.";
  if (name === "NotReadableError") return "A câmera está sendo usada por outro aplicativo. Feche-o e tente de novo.";
  return "Não conseguimos abrir o provador neste navegador. Tente usar uma foto.";
}

export function TryOn({ frames, initialSlug }: { frames: TryOnFrame[]; initialSlug?: string }) {
  const [current, setCurrent] = useState(() => frames.find((f) => f.slug === initialSlug) ?? frames[0]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [faceFound, setFaceFound] = useState(true);
  const [, setLoaded] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const modeRef = useRef<"VIDEO" | "IMAGE">("VIDEO");
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(-1);
  const poseRef = useRef<Pose | null>(null);
  const missesRef = useRef(0);
  const faceRef = useRef(true);
  const photoRef = useRef<HTMLCanvasElement | null>(null);
  const currentRef = useRef(current);
  const imagesRef = useRef(new Map<string, HTMLImageElement>());

  const image = useCallback((frame: TryOnFrame) => {
    let img = imagesRef.current.get(frame.slug);
    if (!img) {
      img = new Image();
      img.decoding = "async";
      img.onload = () => setLoaded((n) => n + 1);
      img.src = frame.asset.src;
      imagesRef.current.set(frame.slug, img);
    }
    return img;
  }, []);

  const setFace = (found: boolean) => {
    if (faceRef.current !== found) {
      faceRef.current = found;
      setFaceFound(found);
    }
  };

  const getLandmarker = async (mode: "VIDEO" | "IMAGE") => {
    if (!landmarkerRef.current) {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const base = `${window.location.origin}/provador/mediapipe`;
      const fileset = await FilesetResolver.forVisionTasks(base);
      const create = (delegate: "GPU" | "CPU") =>
        FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: `${base}/face_landmarker.task`, delegate },
          runningMode: mode,
          numFaces: 1,
          outputFacialTransformationMatrixes: true,
        });
      try {
        landmarkerRef.current = await create("GPU");
      } catch {
        landmarkerRef.current = await create("CPU");
      }
      modeRef.current = mode;
    } else if (modeRef.current !== mode) {
      await landmarkerRef.current.setOptions({ runningMode: mode });
      modeRef.current = mode;
    }
    return landmarkerRef.current;
  };

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(
    () => () => {
      stopCamera();
      landmarkerRef.current?.close();
    },
    [stopCamera],
  );

  // Pré-carrega as armações para a troca ser instantânea.
  useEffect(() => {
    frames.forEach(image);
  }, [frames, image]);

  const loop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !canvas || !landmarker || !streamRef.current) return;
    if (video.readyState >= 2 && video.videoWidth) {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (video.currentTime !== lastTimeRef.current) {
        lastTimeRef.current = video.currentTime;
        const result = landmarker.detectForVideo(video, performance.now());
        const face = result.faceLandmarks[0];
        const pose = face ? computePose(face, w, h, result.facialTransformationMatrixes?.[0]?.data) : null;
        if (pose) {
          poseRef.current = smooth(poseRef.current, pose);
          missesRef.current = 0;
          setFace(true);
        } else if (++missesRef.current > 12) {
          poseRef.current = null;
          setFace(false);
        }
      }
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, w, h);
      const img = image(currentRef.current);
      if (poseRef.current && img.complete) drawFrame(ctx, img, currentRef.current, poseRef.current);
    }
    rafRef.current = requestAnimationFrame(loop);
  };

  const startCamera = async () => {
    setError("");
    setStatus("loading");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotFoundError");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      await getLandmarker("VIDEO");
      poseRef.current = null;
      missesRef.current = 0;
      lastTimeRef.current = -1;
      setFace(true);
      setStatus("camera");
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      stopCamera();
      setError(cameraError(err));
      setStatus("error");
    }
  };

  const usePhoto = async (file: File | undefined) => {
    if (!file) return;
    stopCamera();
    setError("");
    setStatus("loading");
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const ratio = Math.min(1, MAX_PHOTO / Math.max(img.naturalWidth, img.naturalHeight));
      const photo = document.createElement("canvas");
      photo.width = Math.round(img.naturalWidth * ratio);
      photo.height = Math.round(img.naturalHeight * ratio);
      photo.getContext("2d")!.drawImage(img, 0, 0, photo.width, photo.height);
      photoRef.current = photo;
      const landmarker = await getLandmarker("IMAGE");
      const result = landmarker.detect(photo);
      const face = result.faceLandmarks[0];
      poseRef.current = face ? computePose(face, photo.width, photo.height, result.facialTransformationMatrixes?.[0]?.data) : null;
      setFace(Boolean(poseRef.current));
      setStatus("photo");
    } catch {
      setError("Não conseguimos abrir essa foto. Tente outra, de frente e com boa luz.");
      setStatus("error");
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  // No modo foto, redesenha quando troca a armação (ou quando a imagem dela termina de carregar).
  useEffect(() => {
    if (status !== "photo") return;
    const canvas = canvasRef.current;
    const photo = photoRef.current;
    if (!canvas || !photo) return;
    canvas.width = photo.width;
    canvas.height = photo.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(photo, 0, 0);
    const img = image(current);
    if (poseRef.current && img.complete) drawFrame(ctx, img, current, poseRef.current);
  });

  const select = (frame: TryOnFrame) => {
    currentRef.current = frame;
    setCurrent(frame);
    const url = new URL(window.location.href);
    url.searchParams.set("modelo", frame.slug);
    window.history.replaceState(null, "", url);
  };

  const close = () => {
    stopCamera();
    photoRef.current = null;
    poseRef.current = null;
    setStatus("idle");
  };

  const savePicture = async () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d")!;
    if (status === "camera" && video) {
      // A prévia é espelhada (como um espelho); a foto salva também.
      ctx.translate(out.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, out.width, out.height);
      ctx.drawImage(canvas, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      ctx.drawImage(canvas, 0, 0);
    }
    const size = Math.round(out.width / 32);
    ctx.font = `600 ${size}px "DM Sans", sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = size / 3;
    ctx.fillText(`Óticas Olhar Fino · ${currentRef.current.name}`, size, out.height - size);
    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) return;
    const file = new File([blob], `olhar-fino-${currentRef.current.slug}.jpg`, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Provando a ${currentRef.current.name}` });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };

  const active = status === "camera" || status === "photo";

  return (
    <div className={styles.layout}>
      <div className={styles.stage} data-status={status}>
        <video ref={videoRef} className={`${styles.media} ${styles.mirror}`} playsInline muted hidden={status !== "camera"} />
        <canvas
          ref={canvasRef}
          className={`${styles.media} ${status === "camera" ? styles.mirror : styles.contain}`}
          hidden={!active}
          role="img"
          aria-label={`Prévia com a armação ${current.name}`}
        />

        {(status === "idle" || status === "error") && (
          <div className={styles.intro}>
            <svg className={styles.introIcon} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 22c0-4 3-7 8-7s8 3 8 7-3 7-8 7-8-3-8-7z M26 22c0-4 3-7 8-7s8 3 8 7-3 7-8 7-8-3-8-7z M22 21.5c1.3-1 2.7-1 4 0 M6 20l-3-3 M42 20l3-3" />
            </svg>
            <h2 className={styles.introTitle}>Prove no seu rosto</h2>
            <p className={styles.introText}>
              Use a câmera ou uma foto de frente. A imagem é processada só no seu aparelho: nada é gravado nem enviado.
            </p>
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <div className={styles.introActions}>
              <button type="button" className="btn btn-primary" onClick={startCamera}>
                Abrir a câmera
              </button>
              <label className={`btn btn-outline ${styles.fileButton}`}>
                Usar uma foto
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(event) => {
                    usePhoto(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {status === "loading" && (
          <div className={styles.loading} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            Preparando o provador…
          </div>
        )}

        {active && !faceFound && (
          <p className={styles.hint} role="status">
            {status === "camera" ? "Fique de frente para a câmera, com o rosto bem iluminado." : "Não achamos um rosto nessa foto. Tente outra, de frente."}
          </p>
        )}

        {active && (
          <div className={styles.controls}>
            <button type="button" className={styles.control} onClick={savePicture}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.4-2h4.8l1.4 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
              </svg>
              Salvar foto
            </button>
            <button type="button" className={styles.control} onClick={close}>
              {status === "camera" ? "Fechar câmera" : "Sair da foto"}
            </button>
          </div>
        )}
      </div>

      <aside className={styles.panel} aria-label="Armações para provar">
        <div className={styles.current}>
          <span className="eyebrow">Provando agora</span>
          <h2 className={styles.currentName}>{current.name}</h2>
          <p className={styles.currentMeta}>
            {current.colorName} · {formatPrice(current.priceCents)}
            {current.demo && <span className={styles.demo}> (preço de teste)</span>}
          </p>
          <Link href={`/produto/${current.slug}`} className="btn btn-primary">
            Ver detalhes e comprar
          </Link>
        </div>

        <ul className={styles.list}>
          {frames.map((frame) => (
            <li key={frame.slug}>
              <button type="button" className={styles.option} aria-pressed={frame.slug === current.slug} onClick={() => select(frame)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- recorte pequeno e já otimizado */}
                <img src={frame.asset.src} alt="" width={frame.asset.width} height={frame.asset.height} loading="lazy" />
                <span>{frame.name}</span>
              </button>
            </li>
          ))}
        </ul>

        <p className={styles.note}>
          O tamanho é aproximado, calculado pela medida da armação e pelo seu rosto.
          {!current.measured && " A medida deste modelo ainda está sendo conferida."} Na dúvida sobre o tamanho, fale com a equipe no WhatsApp.
        </p>
      </aside>
    </div>
  );
}
