import type { Metadata } from "next"
import { AboutView } from "@/components/about/about-view"

export const metadata: Metadata = {
  title: "About",
  description:
    "Rangeela Star is a vibrant football community connecting local teams, hosting unforgettable tournaments, and sharing every moment from the touchline.",
}

export default function AboutPage() {
  return <AboutView />
}
