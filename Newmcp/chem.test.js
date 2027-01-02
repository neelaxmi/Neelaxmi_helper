import test from "node:test";
import assert from "node:assert";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { assertChemistry } from "../lib/chem.js";
import { registerChemTools } from "../lib/chem-tools.js";

test("save guard", async () => {
  await assertChemistry([{ question: "plain text", options: { A: "1" } }]);
  await assertChemistry([{ question: "{{rxn:CC=C>HBr>CC(Br)C}}", options: { A: "{{smiles:c1ccccc1}}" } }]);
  for (const t of ["{{smiles:C1CC}}", "{{rxn:C=C>HBr}}", "{{smiles:}}"])
    await assert.rejects(assertChemistry([{ question: "Q", options: { A: t } }]), /Nothing saved/);
});
test("MCP tool call", async () => {
  const server = new McpServer({ name: "t", version: "1" }), client = new Client({ name: "c", version: "1" });
  registerChemTools(server);
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const r = await client.callTool({ name: "validate_chemistry", arguments: { smiles: "CC(C)C" } });
  const data = JSON.parse(r.content[0].text);
  assert.ok(data.valid && data.svg.includes("<svg"));
});
test("physics save guard", async () => {
  await assertChemistry([{ question: '{{phy:{"kind":"field","charge":"negative"}:phy}}' }]);
  await assertChemistry([{ question: '{{smiles:CCO}} {{phy:{"kind":"pulley"}:phy}}' }]);
  await assert.rejects(assertChemistry([{ question: '{{phy:{"kind":"bad"}:phy}}' }]), /Nothing saved/);
});
test("biology and mixed save guard", async () => {
  await assertChemistry([{ question: '{{bio:{"diagram":"heart"}:bio}} {{phy:{"kind":"pulley"}:phy}} {{smiles:CCO}}' }]);
  await assert.rejects(assertChemistry([{ question: '{{bio:{"diagram":"x"}:bio}}' }]), /Nothing saved/);
});
test("every tool is registered and callable", async () => {
  const server = new McpServer({ name: "t", version: "1" }), client = new Client({ name: "c", version: "1" });
  registerChemTools(server);
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  const names = (await client.listTools()).tools.map(t => t.name).sort();
  assert.deepStrictEqual(names, ["annotate_science_diagram", "create_biology_question", "create_chemistry_question", "create_physics_question", "preview_biology_diagram", "preview_physics_diagram", "validate_chemistry"]);
  const base = { question: "Q", options: { A: "1", B: "2", C: "3", D: "4" }, answer: "A" };
  const diagrams = { chemistry: { smiles: "CCO" }, physics: { kind: "pulley" }, biology: { diagram: "eye", marks: [{ type: "marker", x: 0.5, y: 0.5, label: "A", target: "lens" }] } };
  for (const [s, diagram] of Object.entries(diagrams)) {
    const r = await client.callTool({ name: `create_${s}_question`, arguments: { ...base, diagram } });
    assert.ok(!r.isError, r.content[0].text);
  }
  const mark = { type: "marker", x: 0.5, y: 0.5, label: "A", target: "t" };
  const calls = { annotate_science_diagram: { annotation: { src: "https://x.test/a", marks: [mark] } }, preview_biology_diagram: { diagram: { diagram: "heart" } }, preview_physics_diagram: { diagram: { kind: "pulley" } }, validate_chemistry: { smiles: "CCO" } };
  for (const [name, args] of Object.entries(calls)) assert.ok(!(await client.callTool({ name, arguments: args })).isError, name);
  assert.ok((await client.callTool({ name: "create_physics_question", arguments: { ...base, diagram: { kind: "nope" } } })).isError);
});
