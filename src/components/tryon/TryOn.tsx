"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { formatPrice } from "@/lib/format";
import { track } from "@/lib/analytics";
import { drawFront, imageReady, type TryOnFrame } from "@/lib/tryon";
import styles from "./TryOn.module.css";

/*
 * Provador virtual. O rosto é acompanhado no próprio aparelho (MediaPipe Face
 * Landmarker, arquivos servidos pelo site). Nenhuma imagem sai do navegador.
 * A armação é a frente recortada da foto real, encaixada pelos centros das
 * lentes sobre as pupilas, no tamanho calculado em milímetros. A pose da cabeça
 * sai em 3D dos pontos do rosto: a frente gira junto e a haste do lado virado
 * para a câmera aparece quando a pessoa vira o rosto.
 */

type Status = "idle" | "loading" | "camera" | "photo" | "error";

type Vec = [number, number, number];

/*
 * Pose da cabeça em 3D, em pixels da imagem (z na mesma escala de x).
 * X vai do olho direito para o esquerdo de quem usa, Y desce da testa ao queixo,
 * Z entra na cabeça (afastando da câmera). Com isso a armação gira para os lados
 * (yaw), inclina para cima e para baixo (pitch) e acompanha a cabeça tombada (roll).
 */
interface Pose {
  center: Vec;
  X: Vec;
  Y: Vec;
  Z: Vec;
  /** pixels por milímetro no rosto */
  ppm: number;
  /** Ponto do rosto junto da orelha, direita e esquerda de quem usa. */
  ears: [Vec, Vec];
  /** Altura da sobrancelha em relação às pupilas, em mm (negativo = acima). */
  browMm: number;
}

const IRIS_MM = 11.7; // diâmetro médio da íris, quase igual em todos os adultos
const AVERAGE_PD_MM = 63; // distância média entre pupilas
const FACE_MM = 136; // largura média do rosto na altura das têmporas (pontos 127 e 356)
const DROP_MM = 1.5; // a pupila costuma ficar um pouco acima do centro da lente
const LENS_FORWARD_MM = 12; // a frente da armação fica uns 12 mm à frente dos olhos
const TEMPLE_MM = 92; // comprimento da haste até a curva da orelha (sem pontos da orelha)
const SMOOTH_MIN = 0.22; // parado: segura firme, sem tremer
const SMOOTH_MAX = 0.8; // mexendo rápido: acompanha sem atraso
const MAX_PHOTO = 1600;
const DETECT_MAX = 640; // lado maior do quadro que vai para o detector (o modelo trabalha em 256 px)
const DETECT_EVERY_MS = 80; // detecta de novo mesmo se o navegador não avançar o currentTime

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec): Vec => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);

/** Base ortonormal a partir de X e de uma direção "para baixo" aproximada. */
function basis(x: Vec, down: Vec) {
  const X = norm(x);
  const Y = norm(sub(down, mul(X, dot(down, X))));
  return { X, Y, Z: cross(X, Y) };
}

function computePose(lm: NormalizedLandmark[], w: number, h: number): Pose | null {
  if (lm.length < 478) return null;
  const p = (i: number): Vec => [lm[i].x * w, lm[i].y * h, lm[i].z * w];
  const flat = (a: number, b: number) => Math.hypot(p(a)[0] - p(b)[0], p(a)[1] - p(b)[1]);
  const right = p(468); // pupila direita de quem usa (à esquerda na imagem)
  const left = p(473);
  const eyeDist = len(sub(left, right));
  if (eyeDist < 8) return null;

  // Cantos externos dos olhos dão o eixo lateral; testa → queixo dá o vertical.
  const { X, Y, Z } = basis(sub(p(263), p(33)), sub(p(152), p(10)));

  // Escala (pixels por mm) por três caminhos independentes; vale a do meio, que
  // descarta a leitura que der errado (íris mal vista, rosto muito largo ou estreito).
  // A íris vista de lado fica estreita, mas a altura dela não muda: fica a maior das duas.
  const iris = Math.max((flat(469, 471) + flat(474, 476)) / 2, (flat(470, 472) + flat(475, 477)) / 2);
  const estimates = [iris / IRIS_MM, eyeDist / AVERAGE_PD_MM, len(sub(p(356), p(127))) / FACE_MM].sort((a, b) => a - b);
  const ppm = estimates[1];

  const center = mul(add(right, left), 0.5);
  const brow = mul(add(p(105), p(334)), 0.5);
  return { center, X, Y, Z, ppm, ears: [p(234), p(454)], browMm: dot(sub(brow, center), Y) / ppm };
}

/** Suavização que se adapta: firme quando a cabeça está parada, rápida quando ela se mexe. */
function smooth(prev: Pose | null, next: Pose): Pose {
  if (!prev) return next;
  const moved = len(sub(next.center, prev.center)) / prev.ppm + len(sub(next.X, prev.X)) * 40; // mm + giro
  const k = Math.min(SMOOTH_MAX, SMOOTH_MIN + moved * 0.06);
  const mix = (a: Vec, b: Vec, t = k): Vec => add(a, mul(sub(b, a), t));
  const { X, Y, Z } = basis(mix(prev.X, next.X), mix(prev.Y, next.Y));
  return {
    center: mix(prev.center, next.center),
    X,
    Y,
    Z,
    ppm: prev.ppm + (next.ppm - prev.ppm) * 0.12, // o tamanho muda devagar: some o "pulsar"
    ears: [mix(prev.ears[0], next.ears[0]), mix(prev.ears[1], next.ears[1])],
    browMm: prev.browMm + (next.browMm - prev.browMm) * 0.2,
  };
}

/** Cor média das pontas da armação (onde a haste encaixa), em "r,g,b", para desenhar as hastes. */
const templeColors = new WeakMap<HTMLImageElement, string>();
function templeColor(img: HTMLImageElement): string {
  const cached = templeColors.get(img);
  if (cached) return cached;
  let color = "30,30,30";
  try {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    const band = Math.max(4, Math.round(c.width * 0.06));
    let r = 0, g = 0, b = 0, n = 0;
    for (const x0 of [0, c.width - band]) {
      const { data } = ctx.getImageData(x0, 0, band, c.height);
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 200) continue;
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
    }
    // Hastes de armação cristal saem quase brancas e somem na pele: escurece um pouco.
    const k = n > 20 ? Math.min(1, 150 / Math.max(1, (r + g + b) / n / 3)) : 1;
    if (n > 20) color = `${Math.round((r / n) * k)},${Math.round((g / n) * k)},${Math.round((b / n) * k)}`;
  } catch {
    /* imagem ainda não pronta: usa o tom escuro padrão */
  }
  templeColors.set(img, color);
  return color;
}

/** Desenha uma haste afinando do encaixe até a orelha, com borda e brilho, sumindo atrás da orelha. */
function drawTemple(ctx: CanvasRenderingContext2D, pts: Vec[], color: string, width: number, alpha: number) {
  const n = pts.length;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const w = (width * (1 - 0.45 * (i / (n - 1)))) / 2; // mais grossa no encaixe
    left.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
    right.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const start = pts[0];
  const end = pts[n - 1];
  const fade = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
  fade.addColorStop(0, `rgba(${color},1)`);
  fade.addColorStop(0.72, `rgba(${color},1)`);
  fade.addColorStop(1, `rgba(${color},0)`);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  left.forEach(([x, y]) => ctx.lineTo(x, y));
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = width * 0.9;
  ctx.shadowOffsetY = width * 0.35;
  ctx.fillStyle = fade;
  ctx.fill();
  ctx.shadowColor = "transparent";
  // contorno escuro: separa a haste da pele e do cabelo
  const edge = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
  edge.addColorStop(0, "rgba(0,0,0,0.35)");
  edge.addColorStop(0.72, "rgba(0,0,0,0.3)");
  edge.addColorStop(1, "rgba(0,0,0,0)");
  ctx.strokeStyle = edge;
  ctx.lineWidth = Math.max(0.6, width * 0.1);
  ctx.stroke();
  // brilho fino na parte de cima
  const shine = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
  shine.addColorStop(0, "rgba(255,255,255,0.45)");
  shine.addColorStop(0.6, "rgba(255,255,255,0.15)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.strokeStyle = shine;
  ctx.lineWidth = Math.max(0.5, width * 0.16);
  ctx.beginPath();
  const top = left[0][1] < right[0][1] ? left : right;
  ctx.moveTo(top[0][0], top[0][1]);
  top.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.stroke();
  ctx.restore();
}

/** Ponto de uma curva quadrática. */
const bezier = (a: Vec, c: Vec, b: Vec, t: number): Vec => add(add(mul(a, (1 - t) * (1 - t)), mul(c, 2 * t * (1 - t))), mul(b, t * t));

function drawFrame(ctx: CanvasRenderingContext2D, img: HTMLImageElement, frame: TryOnFrame, pose: Pose) {
  const [a, b] = frame.asset.lenses;
  const assetDist = Math.hypot(b.x - a.x, b.y - a.y);
  const scale = (frame.centerDistanceMm * pose.ppm) / assetDist;
  const { X, Y, Z, ppm } = pose;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const tilt = Math.atan2(b.y - a.y, b.x - a.x);

  // Enquadramento: a armação apoia no nariz, com a borda de cima perto da sobrancelha.
  // Se a frente subir demais (passar 4 mm da sobrancelha), desce até no máximo 4 mm.
  const topMm = -(mid.y * scale) / ppm + DROP_MM;
  const lower = Math.min(4, Math.max(0, pose.browMm - 4 - topMm));
  const C = add(add(pose.center, mul(Y, (DROP_MM + lower) * ppm)), mul(Z, -LENS_FORWARD_MM * ppm));

  // Hastes: só a do lado virado para a câmera aparece (a outra fica atrás da cabeça).
  // Saem do encaixe na lateral da frente e vão até o ponto do rosto junto da orelha.
  const color = templeColor(img);
  const halfSpan = Math.min(mid.x, frame.asset.width - mid.x) * 0.97; // recorte pode ter um toco de haste num lado só
  const hingeY = (frame.asset.height * 0.36 - mid.y) * scale;
  for (const side of [-1, 1] as const) {
    const facing = -side * X[2]; // > 0 quando esse lado do rosto aponta para a câmera
    const alpha = Math.min(1, Math.max(0, (facing - 0.1) / 0.18));
    if (alpha <= 0) continue;
    const hinge = add(C, add(mul(X, side * halfSpan * scale), mul(Y, hingeY)));
    const ear = pose.ears[side < 0 ? 0 : 1];
    // a haste passa um pouco acima do ponto da orelha e termina logo atrás dele
    let end = add(ear, add(mul(Y, -5 * ppm), mul(Z, 6 * ppm)));
    const reach = dot(sub(end, hinge), Z) / ppm;
    if (!(reach > 50 && reach < 130)) end = add(hinge, add(mul(Z, TEMPLE_MM * ppm), mul(Y, 4 * ppm)));
    const ctrl = add(mul(add(hinge, end), 0.5), mul(Y, -1.5 * ppm));
    const pts = Array.from({ length: 14 }, (_, i) => bezier(hinge, ctrl, end, i / 13));
    drawTemple(ctx, pts, color, 3.6 * ppm, alpha);
  }

  // Frente da armação: um plano girado em 3D e projetado na imagem, com sombra
  // suave no rosto e um pouco mais de contraste, para ler bem em qualquer pele.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 2.6 * ppm;
  ctx.shadowOffsetY = 1.6 * ppm;
  ctx.filter = "contrast(1.12) saturate(1.08)";
  ctx.transform(X[0], X[1], Y[0], Y[1], C[0], C[1]);
  ctx.scale(scale, scale);
  ctx.rotate(-tilt);
  drawFront(ctx, img, frame.asset); // sempre no tamanho do recorte de referência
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
  const lastDetectRef = useRef(0);
  const detectCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
      const now = performance.now();
      if (video.currentTime !== lastTimeRef.current || now - lastDetectRef.current > DETECT_EVERY_MS) {
        lastTimeRef.current = video.currentTime;
        lastDetectRef.current = now;
        // O detector recebe o quadro já desenhado num canvas 2D, nunca o <video> direto.
        // No iPhone (iOS 26) o vídeo da câmera entra na placa de vídeo com a orientação
        // errada: o rosto era medido girado e a armação saía pequena, no canto do rosto.
        // O desenho em 2D sai sempre igual ao que a pessoa vê na tela.
        const r = Math.min(1, DETECT_MAX / Math.max(w, h));
        const dw = Math.round(w * r);
        const dh = Math.round(h * r);
        const detect = (detectCanvasRef.current ??= document.createElement("canvas"));
        if (detect.width !== dw || detect.height !== dh) {
          detect.width = dw;
          detect.height = dh;
        }
        detect.getContext("2d")!.drawImage(video, 0, 0, dw, dh);
        const result = landmarker.detectForVideo(detect, now);
        const face = result.faceLandmarks[0];
        const pose = face ? computePose(face, w, h) : null;
        if (pose) {
          poseRef.current = smooth(poseRef.current, pose);
          missesRef.current = 0;
          setFace(true);
        } else if (++missesRef.current > 12) {
          poseRef.current = null;
          setFace(false);
        }
      }
      // O quadro da câmera é desenhado no mesmo canvas da armação: rosto e armação
      // ficam sempre no mesmo sistema de coordenadas. (No iPhone, o <video> exibido
      // à parte podia ficar com outro tamanho e a armação aparecia fora do rosto.)
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(video, 0, 0, w, h);
      const img = image(currentRef.current);
      if (poseRef.current && imageReady(img)) drawFrame(ctx, img, currentRef.current, poseRef.current);
    }
    rafRef.current = requestAnimationFrame(loop);
  };

  const startCamera = async () => {
    track("tryon_start");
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
    if (file) track("tryon_start");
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
      poseRef.current = face ? computePose(face, photo.width, photo.height) : null;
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
    if (poseRef.current && imageReady(img)) drawFrame(ctx, img, current, poseRef.current);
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
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d")!;
    if (status === "camera") {
      // A prévia é espelhada (como um espelho); a foto salva também. O canvas já tem o vídeo e a armação.
      ctx.translate(out.width, 0);
      ctx.scale(-1, 1);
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
        {/* O vídeo só alimenta o canvas: fica invisível, mas não com display:none, que pausa a câmera no iPhone. */}
        <video ref={videoRef} className={styles.feed} playsInline muted autoPlay aria-hidden="true" />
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
              Use a câmera ou uma foto. Com a câmera, gire a cabeça devagar para os lados, para cima e para baixo: a armação
              acompanha e você vê como fica de perfil. A imagem é processada só no seu aparelho: nada é gravado nem enviado.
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
