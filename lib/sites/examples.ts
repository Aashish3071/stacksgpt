import type { CategoryId } from "./content";

export const EXAMPLES = [
  { slug: "dental", id: "demo-smile-studio-dental", name: "Smile Park Dental", category: "dentist", image: "/examples/dental.jpg" },
  { slug: "counselling", id: "demo-dr-anita-rao", name: "Dr Anita Rao", category: "therapist", image: "/examples/practice.jpg" },
  { slug: "interiors", id: "demo-form-and-hearth", name: "Form & Hearth", category: "interior_designer", image: "/examples/interiors.jpg" },
] as const satisfies ReadonlyArray<{slug: string; id: string; name: string; category: CategoryId; image: string}>;
