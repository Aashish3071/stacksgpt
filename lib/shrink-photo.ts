/** Longest side of a shrunk photo: sharp enough for a full-width hero picture. */
const MAX_SIDE = 2000;
/** Photos below this size are sent as they are. */
const SMALL_ENOUGH = 1024 * 1024;

/**
 * Makes a large photo smaller in the browser before it is uploaded, so a
 * phone photo of any size fits a guest's limit. Transparent pictures (logos)
 * stay PNG, everything else becomes JPEG. Returns the original when it is
 * already small, is animated (GIF), or cannot be read here.
 */
export async function shrinkPhoto(file: File, contentType: string): Promise<File> {
  if (file.size <= SMALL_ENOUGH || contentType === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const type = contentType !== "image/jpeg" && hasTransparency(ctx, canvas) ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
    if (!blob || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[a-z0-9]{1,10}$/i, "") || "photo";
    return new File([blob], `${base}.${type === "image/png" ? "png" : "jpg"}`, { type });
  } catch {
    return file;
  }
}

function hasTransparency(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): boolean {
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}
