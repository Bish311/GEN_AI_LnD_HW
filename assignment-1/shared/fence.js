export function fenceData(name, value) {
  return `<${name}>\n${String(value).replaceAll("<", "&lt;")}\n</${name}>`;
}
