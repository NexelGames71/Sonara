import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { MarketingHero } from "@/components/marketing/MarketingHero";
import { FeatureGrid } from "@/components/marketing/FeatureGrid";
import { AIMotionShowcase } from "@/components/marketing/AIMotionShowcase";
import { VoicesCatalog } from "@/components/marketing/VoicesCatalog";
import { CallToAction } from "@/components/marketing/CallToAction";

/**
 * Marketing home — composes the public-facing sections of Sonara.
 * The page is a thin shell: each section is its own component under
 * `components/marketing/`, so future tweaks to a section stay local.
 */
export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--color-cream)]">
      <Nav />
      <MarketingHero />
      <FeatureGrid />
      <AIMotionShowcase />
      <VoicesCatalog />
      <CallToAction />
      <Footer />
    </div>
  );
}
