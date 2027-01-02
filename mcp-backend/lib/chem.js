// Chemistry tags: {{smiles:CC(C)C}}  {{rxn:C=C>HBr>CCBr}}  (same syntax as quiz/chem.js)
import { createRequire } from "node:module";
import phy from "./physics.cjs";
import bio from "./biology.cjs";
import ann from "./annotate.cjs";
const require = createRequire(import.meta.url);
const TAG = /\{\{(smiles|rxn):([\s\S]+?)\}\}/g;
let loading;
const load = () => loading || (loading = require("@rdkit/rdkit")());

export const CHEM_HELP = "Organic structures: write {{smiles:CC(C)C}} or {{rxn:CC=C>HBr>CC(Br)C}} inside question, option or explanation text. Invalid SMILES is rejected. For any organic question, use these tags wherever the structure can be represented accurately. If a structure is unclear, or is a Newman, Fischer or curved-arrow diagram, keep it as an image. Do not guess. Physics diagrams: {{phy:JSON:phy}}. kind = scene{objects:[{id,type:human|block|ball|boat|car|building|tree|pulley|spring|water|ground,x:0-320,y:0-220,on?,action?:walk|push,label?}],arrows:[{target,angle,label}]}, incline{angle,forces?,friction?:up|down}, pulley{m1,m2}, projectile{angle,u?}, graph{points|sine:{amplitude,period,cycles},xLabel,yLabel}, circuit{source:{type,label},load:{type,label}|{series:[]}|{parallel:[]}}, field{charge,direction?}, lens{type:convex|concave,u,f}. Use only values stated in the question; if a figure does not fit, keep it as an image. Biology: {{bio:JSON:bio}} with diagram = animal_cell|plant_cell|heart|nephron|eye|monocot_root|dicot_stem (labels?, highlight?:[part], markers?:{A:part} for identify questions; a wrong part name returns the valid list), dna{sequence}, punnett{p1,p2,blank?}, food_chain{items}, pyramid{levels:[{name,value}],unit?}, mitosis{stage}. Diagrams are schematic and not expert-verified: ask the user to check them. Existing figure: keep the original image and annotate it with {{img:{\"src\":URL,\"marks\":[{\"type\":\"marker|arrow|double|curve|box|circle\",\"x\":0-1,\"y\":0-1,\"to\":[x,y],\"label\":\"A\",\"target\":\"structure name\"}]}:img}}. Place marks only where you can see the target; otherwise ask the user. Add diagrams only when the question needs one.";

function svgOf(R, smiles) {
  if (!smiles || /[\s<>]/.test(smiles)) return null;
  const mol = R.get_mol(smiles);
  if (!mol) return null;
  try { return mol.is_valid() ? mol.get_svg(220, 160) : null; } finally { mol.delete(); }
}

function check(R, text) {
  const errors = [];
  const rest = String(text).replace(TAG, (tag, type, body) => {
    const p = type === "smiles" ? [body] : body.split(">");
    if (type === "rxn" && (p.length < 3 || p.length % 2 === 0)) errors.push("Bad reaction format: " + tag);
    else p.forEach((part, i) => {
      if (i % 2) return; // reagent / condition label
      for (const s of part.trim().split(/\s\+\s/)) if (!svgOf(R, s.trim())) errors.push('Invalid SMILES "' + s + '"');
    });
    return "";
  });
  if (/\{\{\s*(smiles|rxn)/i.test(rest)) errors.push("Malformed chemistry tag");
  return errors;
}

export async function chemErrors(questions) {
  const raw = questions.map(q => [q?.question ?? q?.questionText ?? q?.text, q?.explanation, ...Object.values(q?.options || {})].filter(Boolean).map(String));
  const errs = raw.flatMap((l, i) => l.flatMap(t => [...phy.validateText(t), ...bio.validateText(t), ...ann.validateText(t)].map(e => `Question ${i + 1}: ${e}`)));
  const texts = raw.map(l => l.map(t => t.replace(/\{\{img:[\s\S]+?:img\}\}/g, "").replace(/\{\{bio:[\s\S]+?:bio\}\}/g, "").replace(/\{\{phy:[\s\S]+?:phy\}\}/g, "")));
  if (!texts.flat().some(t => /\{\{\s*(smiles|rxn)/i.test(t))) return errs; // ordinary questions never load RDKit
  const R = await load();
  return errs.concat(texts.flatMap((list, i) => list.flatMap(t => check(R, t).map(e => `Question ${i + 1}: ${e}`))));
}

export async function assertChemistry(questions) {
  const errors = await chemErrors(questions);
  if (errors.length) throw new Error("Nothing saved. " + errors.slice(0, 20).join("; "));
}

export async function previewSmiles(smiles) { return svgOf(await load(), smiles); }
