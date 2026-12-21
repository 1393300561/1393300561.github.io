const REQUIRED_MODEL_FILES = ["Moc", "Textures"];

export const yayaLive2dContract = Object.freeze({
  modelPath: "/themes/fuyukawa-kagari/live2d/yaya/model3.json",
  fallback: "portrait",
  required: ["model3.json", "moc3", "纹理 PNG", "physics3.json"],
  parameters: [
    "ParamAngleX",
    "ParamAngleY",
    "ParamAngleZ",
    "ParamEyeLOpen",
    "ParamEyeROpen",
    "ParamEyeBallX",
    "ParamEyeBallY",
    "ParamMouthOpenY",
    "ParamMouthForm",
    "ParamBrowLY",
    "ParamBrowRY"
  ]
});

export function isModel3Manifest(value) {
  if (!value || typeof value !== "object") return false;
  const fileReferences = value.FileReferences;
  if (!fileReferences || typeof fileReferences !== "object") return false;
  return REQUIRED_MODEL_FILES.every((key) => {
    const reference = fileReferences[key];
    return key === "Textures"
      ? Array.isArray(reference) && reference.length > 0 && reference.every((path) => typeof path === "string")
      : typeof reference === "string" && reference.length > 0;
  });
}

export function resolveModel3Files(manifest, modelUrl) {
  if (!isModel3Manifest(manifest) || typeof modelUrl !== "string") return null;
  const base = new URL(".", modelUrl);
  return {
    moc: new URL(manifest.FileReferences.Moc, base).href,
    textures: manifest.FileReferences.Textures.map((path) => new URL(path, base).href),
    physics: typeof manifest.FileReferences.Physics === "string"
      ? new URL(manifest.FileReferences.Physics, base).href
      : null,
    motions: manifest.FileReferences.Motions ?? {}
  };
}

export async function probeModel3(modelUrl, fetcher = globalThis.fetch) {
  if (typeof modelUrl !== "string" || !modelUrl || typeof fetcher !== "function") return null;
  try {
    const response = await fetcher(modelUrl, { cache: "no-store" });
    if (!response?.ok) return null;
    const manifest = await response.json();
    if (!isModel3Manifest(manifest)) return null;
    return {
      manifest,
      files: resolveModel3Files(manifest, modelUrl),
      modelUrl
    };
  } catch {
    return null;
  }
}
