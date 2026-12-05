const files = import.meta.glob("../images/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const urls = new Map(
  Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(/\.png$/, ""), url]),
);

// Every picture in images/, and none from images/icons/.
export const cabinetStickers = [...urls.entries()]
  .map(([id, url]) => ({ id, url }))
  .sort((a, b) => a.id.localeCompare(b.id));

export function stickerUrl(id: string): string | undefined {
  return urls.get(id);
}

export function stickerLabel(id: string): string {
  return id.replace(/-/g, " ");
}
