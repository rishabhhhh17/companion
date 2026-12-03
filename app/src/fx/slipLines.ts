// M143: the 3D receipt slip's lines, from the receipt's own checks (never invented): the product's receipt, the project, each
// check that passed, then "proven". Pure, so it is tested without a GPU.
export type SlipStep = { label: string; status: string };

export function slipLines(product: string, project: string, steps: readonly SlipStep[]): string[] {
  const name = project.split("/").filter(Boolean).at(-1) ?? "";
  const passed = steps.filter((s) => s.status === "passed").slice(0, 5).map((s) => `${s.label.toLowerCase().slice(0, 18).padEnd(18)} passed`);
  return [`${product.toLowerCase()} receipt`, name, "", ...passed, "", "proven. undo any time"];
}
