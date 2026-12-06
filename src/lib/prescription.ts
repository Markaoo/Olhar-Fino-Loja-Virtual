import type { EyeValues, PrescriptionData } from "./lenses";

/** Converte "−1,25", "-1.25", "+2" etc. em número; vazio vira null. */
export function parseDiopter(raw: string): number | null {
  const text = raw.trim().replace(",", ".").replace("−", "-").replace(/\s+/g, "");
  if (!text) return null;
  if (!/^[+-]?\d{1,2}(\.\d{1,2})?$/.test(text)) return NaN;
  return Number(text);
}

const isQuarter = (n: number) => Math.abs(n * 4 - Math.round(n * 4)) < 1e-9;

export interface PrescriptionCheck {
  errors: string[];
  maxAbsSphere: number;
  maxAbsCylinder: number;
}

function checkEye(eye: EyeValues, name: string, needsAddition: boolean, errors: string[]) {
  const sph = parseDiopter(eye.sphere);
  const cyl = parseDiopter(eye.cylinder);
  const add = parseDiopter(eye.addition);
  const axis = eye.axis.trim();

  if (sph !== null && (Number.isNaN(sph) || sph < -20 || sph > 20 || !isQuarter(sph)))
    errors.push(`${name}: esférico inválido. Use valores como −1,25 ou +2,00.`);
  if (cyl !== null && (Number.isNaN(cyl) || cyl < -10 || cyl > 10 || !isQuarter(cyl)))
    errors.push(`${name}: cilíndrico inválido. Use valores como −0,75.`);
  if (cyl && !axis) errors.push(`${name}: com cilíndrico, o eixo é obrigatório (0 a 180).`);
  if (axis && (!/^\d{1,3}$/.test(axis) || Number(axis) > 180)) errors.push(`${name}: eixo deve ser um número de 0 a 180.`);
  if (needsAddition) {
    if (add === null) errors.push(`${name}: o multifocal precisa da adição (ADD) da receita.`);
    else if (Number.isNaN(add) || add < 0.75 || add > 4 || !isQuarter(add)) errors.push(`${name}: adição inválida. Use de +0,75 a +4,00.`);
  }
  return { sph: sph && !Number.isNaN(sph) ? sph : 0, cyl: cyl && !Number.isNaN(cyl) ? cyl : 0 };
}

export function checkPrescription(data: PrescriptionData, multifocal: boolean): PrescriptionCheck {
  const errors: string[] = [];
  const od = checkEye(data.od, "Olho direito", multifocal, errors);
  const oe = checkEye(data.oe, "Olho esquerdo", multifocal, errors);
  const filled = [data.od.sphere, data.od.cylinder, data.oe.sphere, data.oe.cylinder].some((v) => v.trim());
  if (!filled) errors.unshift("Preencha pelo menos o esférico ou o cilíndrico de um dos olhos.");
  const dp = data.dp.trim();
  if (dp && (!/^\d{2}(\.\d)?$/.test(dp.replace(",", ".")) || Number(dp.replace(",", ".")) < 45 || Number(dp.replace(",", ".")) > 80))
    errors.push("Distância pupilar (DP) deve ficar entre 45 e 80 mm.");
  return {
    errors,
    maxAbsSphere: Math.max(Math.abs(od.sph), Math.abs(oe.sph)),
    maxAbsCylinder: Math.max(Math.abs(od.cyl), Math.abs(oe.cyl)),
  };
}
