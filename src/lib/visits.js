import { get, put, BlobPreconditionFailedError } from "@vercel/blob";

export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });

export async function readMonth(month) {
  const result = await get("visingar/" + month + ".json", { access: "private", useCache: false });
  if (!result) return { days: {} };
  return { days: await new Response(result.stream).json(), etag: result.blob.etag };
}

export async function countPage(path) {
  const day = today();
  const month = day.slice(0, 7);
  // Unngå å overskrive samtidige visingar. Første skriving opprettar fila.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { days, etag } = await readMonth(month);
    const pages = days[day] ??= {};
    pages[path] = (pages[path] ?? 0) + 1;
    try {
      await put("visingar/" + month + ".json", JSON.stringify(days), {
        access: "private", addRandomSuffix: false, contentType: "application/json",
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return;
    } catch (error) {
      if (attempt === 2 || (etag && !(error instanceof BlobPreconditionFailedError))) throw error;
    }
  }
}
