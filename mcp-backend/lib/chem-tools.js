import { z } from "zod";
import phy from "./physics.cjs";
import bio from "./biology.cjs";
import ann from "./annotate.cjs";
import { chemErrors, previewSmiles, CHEM_HELP } from "./chem.js";
const out = v => ({ content: [{ type: "text", text: JSON.stringify(v, null, 2) }] });

const TAGS = {
  chemistry: d => d.smiles ? `{{smiles:${d.smiles}}}` : d.rxn ? `{{rxn:${d.rxn}}}` : null,
  physics: d => d.kind ? `{{phy:${JSON.stringify(d)}:phy}}` : null,
  biology: d => d.diagram ? `{{bio:${JSON.stringify(d)}:bio}}` : null
};

export function registerChemTools(s) {
  for (const subject of Object.keys(TAGS)) s.registerTool(`create_${subject}_question`, {
    description: `Build and validate one ${subject} MCQ in the question bank format. Does NOT save: pass the result to save_questions_to_question_bank. diagram is optional: this subject's diagram data, or {src, marks} to annotate an existing image. ` + CHEM_HELP,
    inputSchema: { question: z.string().min(1), options: z.object({ A: z.string().min(1), B: z.string().min(1), C: z.string().min(1), D: z.string().min(1) }),
      answer: z.enum(["A", "B", "C", "D"]), explanation: z.string().optional(), chapter: z.string().optional(), topic: z.string().optional(), diagram: z.record(z.any()).optional() }
  }, async ({ diagram, question, ...rest }) => {
    let tag = "";
    if (diagram) {
      tag = diagram.marks && diagram.src ? `{{img:${JSON.stringify(diagram)}:img}}` : TAGS[subject](diagram);
      if (!tag) throw new Error(`diagram does not match the ${subject} format`);
    }
    const q = { question: tag ? `${question} ${tag}` : question, subject: subject[0].toUpperCase() + subject.slice(1), ...rest };
    const errors = await chemErrors([q]);
    if (errors.length) throw new Error(errors.join("; "));
    return out({ saved: false, status: "structurally_valid_requires_review", question: q });
  });
  s.registerTool("annotate_science_diagram", {
    description: "Validate labels, arrows and highlights on an existing image and return the SVG without saving. " + CHEM_HELP,
    inputSchema: { annotation: z.record(z.any()) }
  }, async ({ annotation }) => out({ status: "structurally_valid_requires_review", svg: ann.svg(JSON.stringify(annotation)) }));
  s.registerTool("preview_biology_diagram", {
    description: "Validate one biology diagram JSON and return its SVG without saving. " + CHEM_HELP,
    inputSchema: { diagram: z.record(z.any()) }
  }, async ({ diagram }) => out({ svg: bio.svg(JSON.stringify(diagram)) }));
  s.registerTool("preview_physics_diagram", {
    description: "Validate one physics diagram JSON and return its SVG without saving. " + CHEM_HELP,
    inputSchema: { diagram: z.record(z.any()) }
  }, async ({ diagram }) => out({ svg: phy.svg(JSON.stringify(diagram)) }));
  s.registerTool("validate_chemistry", {
    description: "Check chemistry questions or one SMILES without saving; returns errors, and an SVG preview for smiles. " + CHEM_HELP,
    inputSchema: { smiles: z.string().max(500).optional(), questions: z.array(z.record(z.any())).max(400).optional() }
  }, async ({ smiles, questions }) => {
    if (!smiles && !questions?.length) throw new Error("Provide smiles or questions.");
    const errors = await chemErrors(questions || []);
    const svg = smiles ? await previewSmiles(smiles) : undefined;
    if (smiles && !svg) errors.push('Invalid SMILES "' + smiles + '"');
    return out({ valid: !errors.length, errors, svg });
  });
}
