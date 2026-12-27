export function fenceData(name: string, value: string): string {
  return `<${name}>\n${value.replaceAll("<", "&lt;")}\n</${name}>`;
}
