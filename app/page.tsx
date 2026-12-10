import type { Metadata } from "next";
import { Suspense } from "react";
import Home from "./Home";

/**
 * Absolute title: the layout's "%s · LAWFIC" template must not apply here —
 * the morning homepage's title was exactly this string.
 */
export const metadata: Metadata = {
  title: { absolute: "LAWFIC — Business registrations and licences in India" },
  description:
    "Business registrations and licences in India — document services delivered by experts, with honest pricing and support when you need it.",
};

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
