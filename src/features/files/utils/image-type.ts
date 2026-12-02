// Trust the file bytes, not the browser-sent type: returns the storage extension or null.
export async function imageExtension(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const png = bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((n,i) => bytes[i] === n);
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = new TextDecoder().decode(bytes.slice(0,4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8,12)) === "WEBP";
  if (file.type === "image/png" && png) return "png";
  if (file.type === "image/jpeg" && jpeg) return "jpg";
  if (file.type === "image/webp" && webp) return "webp";
  return null;
}
