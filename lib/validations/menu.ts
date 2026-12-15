import { z } from "zod";
import { MenuCategory } from "@prisma/client";

export const menuItemNameSchema = z
  .string()
  .trim()
  .min(1, "El nombre es obligatorio")
  .max(60, "Máximo 60 caracteres");

export const menuItemPriceSchema = z.coerce
  .number({ invalid_type_error: "Precio inválido" })
  .positive("El precio debe ser mayor a 0")
  .max(99999, "Precio máximo $99,999");

export const menuCategorySchema = z.nativeEnum(MenuCategory, {
  errorMap: () => ({ message: "Categoría inválida" }),
});

export const createMenuItemSchema = z.object({
  name: menuItemNameSchema,
  price: menuItemPriceSchema,
  category: menuCategorySchema.optional().default(MenuCategory.BEBIDAS),
  imageUrl: z
    .string()
    .trim()
    .url("URL de imagen inválida")
    .optional()
    .nullable(),
});

export const updateMenuItemSchema = z
  .object({
    name: menuItemNameSchema.optional(),
    price: menuItemPriceSchema.optional(),
    category: menuCategorySchema.optional(),
    imageUrl: z
      .union([z.string().trim().url("URL de imagen inválida"), z.null()])
      .optional(),
    isSoldOut: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "No hay cambios",
  });

export const barEnabledPatchSchema = z.object({
  barEnabled: z.boolean(),
});

export const menuReorderSchema = z.object({
  orderedIds: z
    .array(z.string().min(1))
    .min(1, "Falta el orden de productos"),
});

export const menuDuplicateSchema = z.object({
  fromEventId: z.string().min(1, "Falta el evento origen"),
});