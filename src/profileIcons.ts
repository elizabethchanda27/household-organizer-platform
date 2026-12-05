import type { Accessory } from "./types";

const files = import.meta.glob("../images/icons/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export const profileIcons = Object.entries(files)
  .map(([path, url]) => ({
    id: path.split("/").pop()!.replace(/\.png$/, ""),
    url,
  }))
  .sort((a, b) => a.id.localeCompare(b.id));

const iconUrls = new Map(profileIcons.map((icon) => [icon.id, icon.url]));

const accessories = new Set<Accessory>(["none", "headphones", "sunglasses", "flower", "book", "crown", "laptop", "bow"]);

export function profileIconUrl(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  return iconUrls.get(value);
}

export function asAccessory(value: string | undefined | null): Accessory {
  if (value && accessories.has(value as Accessory)) return value as Accessory;
  return "none";
}
