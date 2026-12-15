import { MenuCategory } from "@prisma/client";

export const MENU_CATEGORY_CHIPS: {
  value: MenuCategory;
  emoji: string;
  label: string;
}[] = [
  { value: MenuCategory.CERVEZAS, emoji: "🍺", label: "CERVEZAS" },
  { value: MenuCategory.COCTELES, emoji: "🍹", label: "COCTELES" },
  { value: MenuCategory.SHOTS, emoji: "🥃", label: "SHOTS" },
  { value: MenuCategory.BOTELLAS, emoji: "🍾", label: "BOTELLAS" },
  { value: MenuCategory.BEBIDAS, emoji: "🥤", label: "BEBIDAS" },
  { value: MenuCategory.COMIDA, emoji: "🍔", label: "COMIDA" },
  { value: MenuCategory.OTRO, emoji: "➕", label: "OTRO" },
];

export const MENU_CATEGORY_ORDER = MENU_CATEGORY_CHIPS.map((c) => c.value);

export function sortCategories(categories: string[]): string[] {
  const rank = new Map(MENU_CATEGORY_ORDER.map((c, i) => [c, i]));
  return [...categories].sort(
    (a, b) => (rank.get(a as MenuCategory) ?? 99) - (rank.get(b as MenuCategory) ?? 99)
  );
}

export const MENU_QUICK_SUGGESTIONS: { name: string; category: MenuCategory }[] =
  [
    { name: "Cerveza", category: MenuCategory.CERVEZAS },
    { name: "Tequila", category: MenuCategory.SHOTS },
    { name: "Vodka", category: MenuCategory.SHOTS },
    { name: "Agua", category: MenuCategory.BEBIDAS },
    { name: "Refresco", category: MenuCategory.BEBIDAS },
    { name: "Botella de whisky", category: MenuCategory.BOTELLAS },
  ];