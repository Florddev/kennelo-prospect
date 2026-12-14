import { z } from "zod"

import { USER_ROLES } from "./constants"

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("E-mail invalide"))

export const passwordField = z
  .string()
  .min(8, "8 caractères minimum")
  .max(200, "200 caractères maximum")

export const nameField = z
  .string()
  .trim()
  .min(1, "Indiquez votre nom")
  .max(100, "100 caractères maximum")

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1, "Indiquez votre mot de passe"),
  next: z.string(),
})

export const registerSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
})

export const userCreateSchema = registerSchema.extend({
  role: z.enum(USER_ROLES),
})

export const profileSchema = z.object({ name: nameField })

export const emailChangeSchema = z.object({
  email: emailField,
  currentPassword: z.string().min(1, "Indiquez votre mot de passe"),
})

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Indiquez le mot de passe actuel"),
  password: passwordField,
})

export const passwordResetSchema = z.object({ password: passwordField })

/** Destination après connexion : un chemin interne seulement */
export const safeNext = (next: string) =>
  next.startsWith("/") && !next.startsWith("//") ? next : "/"
