/**
 * Vincoli editoriale per le copertine dei comunicati.
 * Verifica sul browser prima dell'upload; il bucket Supabase impone MIME e peso.
 */
export const NEWS_COVER_MAX_INPUT = 5 * 1024 * 1024;
export const NEWS_COVER_MAX_OUTPUT = 2 * 1024 * 1024;
export const NEWS_PDF_MAX_BYTES = 10 * 1024 * 1024;
export const NEWS_COVER_RATIO = 16 / 9;
export const NEWS_COVER_WIDTH = 1600;
export const NEWS_COVER_HEIGHT = 900;

export type PreparedNewsCover = {
  file: File;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  cropped: boolean;
};

function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
}

/**
 * Ritaglio CENTRALE 16:9 e conversione WebP.
 * L'operatore vede l'anteprima esatta del risultato e puo' sostituire la foto.
 * Il crop non contiene riconoscimento automatico del volto.
 */
export async function prepareNewsCover(source: File): Promise<PreparedNewsCover> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(source.type)) {
    throw new Error("Copertina non valida: scegli JPG, PNG oppure WebP.");
  }
  if (source.size < 1 || source.size > NEWS_COVER_MAX_INPUT) {
    throw new Error("La copertina originale deve essere inferiore a 5 MB.");
  }
  if (!("createImageBitmap" in window)) {
    throw new Error("Il browser non supporta la conversione: aggiorna il browser.");
  }
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(source);
  } catch {
    throw new Error("Impossibile leggere l'immagine. Scegli un file JPG, PNG o WebP valido.");
  }
  try {
    const iw = image.width;
    const ih = image.height;
    if (!iw || !ih) throw new Error("Dimensioni immagine non valide.");
    const sourceRatio = iw / ih;
    const cropW = sourceRatio > NEWS_COVER_RATIO ? ih * NEWS_COVER_RATIO : iw;
    const cropH = cropW / NEWS_COVER_RATIO;
    if (cropW < 960 || cropH < 540) {
      throw new Error("La fotografia e' troppo piccola: dopo il ritaglio deve avere almeno 960 × 540 px. Consigliato 1600 × 900 px.");
    }
    const cropped = Math.abs(sourceRatio - NEWS_COVER_RATIO) / NEWS_COVER_RATIO > 0.025;
    const outputWidth = Math.min(NEWS_COVER_WIDTH, Math.round(cropW));
    const outputHeight = Math.round(outputWidth * 9 / 16);
    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Conversione immagini non disponibile.");
    const sx = (iw - cropW) / 2;
    const sy = (ih - cropH) / 2;
    context.drawImage(image, sx, sy, cropW, cropH, 0, 0, outputWidth, outputHeight);
    let blob: Blob | null = null;
    for (const quality of [0.85, 0.76, 0.65, 0.52]) {
      blob = await canvasBlob(canvas, quality);
      if (blob?.type === "image/webp" && blob.size <= NEWS_COVER_MAX_OUTPUT) break;
    }
    if (!blob || blob.type !== "image/webp" || blob.size > NEWS_COVER_MAX_OUTPUT) {
      throw new Error("Impossibile comprimere la foto sotto 2 MB. Scegli un'immagine meno pesante.");
    }
    return {
      file: new File([blob], "copertina-comunicato.webp", { type: "image/webp" }),
      originalWidth: iw, originalHeight: ih, outputWidth, outputHeight, cropped,
    };
  } finally {
    image.close();
  }
}

export function validateNewsPdf(file: File): void {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("L'allegato deve essere in formato PDF.");
  }
  if (file.size < 1 || file.size > NEWS_PDF_MAX_BYTES) {
    throw new Error("Il PDF deve essere inferiore a 10 MB.");
  }
}

export function formatFileSize(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2).replace(".", ",") + " MB";
}
