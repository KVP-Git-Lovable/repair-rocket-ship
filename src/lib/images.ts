/** Redraws a photo as a smaller JPEG, so uploads stay light and PDFs can embed it. */
export async function toJpeg(source: Blob, maxSide = 1600): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(source).catch(() => {
    throw new Error("Couldn't read that photo. Use a JPG or PNG.");
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  const blob = await (await fetch(dataUrl)).blob();
  return { blob, dataUrl, width: canvas.width, height: canvas.height };
}
