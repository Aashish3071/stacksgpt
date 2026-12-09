import { z } from "zod";

/**
 * Forms the owner designs (Starter and Pro). Client-safe: the Studio's form
 * builder, the published site and the server all read from here.
 *
 * A form shows on the website where the AI placed <sg-form id="…"> and on
 * its own page at /forms/{id}. Every answer arrives as a lead.
 */

export const FIELD_TYPES = ["text", "email", "phone", "textarea", "select", "date", "number"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const MAX_FIELDS = 20;

export const FormFieldSchema = z.object({
  id: z.string().regex(/^f[a-z0-9]{1,12}$/),
  label: z.string().trim().min(1).max(80),
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  /** Choices of a "select" field. */
  options: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});
export type FormField = z.infer<typeof FormFieldSchema>;

export const FormInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  intro: z.string().trim().max(400).default(""),
  button: z.string().trim().max(40).default(""),
  fields: z
    .array(FormFieldSchema)
    .min(1)
    .max(MAX_FIELDS)
    .refine((f) => new Set(f.map((x) => x.id)).size === f.length, "Field ids must differ")
    .refine((f) => f.every((x) => x.type !== "select" || x.options.length > 0), "A choice field needs choices"),
});
export type FormInput = z.infer<typeof FormInputSchema>;

export type FormDef = FormInput & { id: string };

/** Form ids as they appear in <sg-form id="…"> and /forms/{id}. */
export const FORM_ID = /^frm_[A-Za-z0-9_-]{6,20}$/;

/** A new form's starting fields: a quote request, the most common ask. */
export function starterFields(labels: { name: string; contact: string; message: string }): FormField[] {
  return [
    { id: "fname", label: labels.name, type: "text", required: true, options: [] },
    { id: "fcontact", label: labels.contact, type: "email", required: true, options: [] },
    { id: "fmessage", label: labels.message, type: "textarea", required: true, options: [] },
  ];
}

const MAX_ANSWER = 2000;

/**
 * Checks a visitor's answers against the form. Returns the answers in field
 * order, or the label of the first field that is missing or wrong.
 */
export function readAnswers(fields: FormField[], get: (id: string) => string): { ok: true; answers: { label: string; value: string }[] } | { ok: false; field: string } {
  const answers: { label: string; value: string }[] = [];
  for (const f of fields) {
    const value = get(f.id).trim().slice(0, f.type === "textarea" ? MAX_ANSWER : 300);
    if (!value) {
      if (f.required) return { ok: false, field: f.label };
      continue;
    }
    if (f.type === "email" && !z.email().safeParse(value).success) return { ok: false, field: f.label };
    if (f.type === "phone" && !/^[+()\d\s.-]{5,30}$/.test(value)) return { ok: false, field: f.label };
    if (f.type === "number" && !/^-?\d+([.,]\d+)?$/.test(value)) return { ok: false, field: f.label };
    if (f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return { ok: false, field: f.label };
    if (f.type === "select" && !f.options.includes(value)) return { ok: false, field: f.label };
    answers.push({ label: f.label, value });
  }
  return { ok: true, answers };
}

/**
 * The lead's name and contact from a form's answers: the first name-like
 * text field, and the first email or phone answer.
 */
export function leadIdentity(fields: FormField[], answers: { label: string; value: string }[]): { name: string; contact: string } {
  const value = (f: FormField) => answers.find((a) => a.label === f.label)?.value ?? "";
  const contact = fields.filter((f) => f.type === "email" || f.type === "phone").map(value).find(Boolean) ?? "";
  const nameField = fields.find((f) => f.type === "text" && /name|nom|nombre|name|nome|naam|imię|isim|ad|名前|nama|नाम|اسم/i.test(f.label)) ?? fields.find((f) => f.type === "text");
  const name = (nameField ? value(nameField) : "") || contact || "—";
  return { name: name.slice(0, 80), contact: contact.slice(0, 120) };
}

/** One line per answer, for the lead's message and the owner's email. */
export function answersText(answers: { label: string; value: string }[]): string {
  return answers.map((a) => `${a.label}: ${a.value}`).join("\n").slice(0, 2000);
}
