import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { LogoStrip } from "@/components/landing/LogoStrip";
import { UseCaseTabs } from "@/components/landing/UseCaseTabs";
import { FeatureAccordion } from "@/components/landing/FeatureAccordion";
import { Testimonials } from "@/components/landing/Testimonials";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { CookieBanner } from "@/components/landing/CookieBanner";

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <LogoStrip />
        <UseCaseTabs />
        <FeatureAccordion />
        <Testimonials />
        <FinalCTA />
      </main>
      <Footer />
      <CookieBanner />
    </>
  );
}
