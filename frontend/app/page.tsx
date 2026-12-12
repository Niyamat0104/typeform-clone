import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { UseCaseTabs } from "@/components/landing/UseCaseTabs";
import { FeatureAccordion } from "@/components/landing/FeatureAccordion";
import { IntegrationsMarquee } from "@/components/landing/IntegrationsMarquee";
import { Stats } from "@/components/landing/Stats";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { CookieBanner } from "@/components/landing/CookieBanner";
import { ChatLauncher } from "@/components/landing/ChatLauncher";

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <UseCaseTabs />
        <FeatureAccordion />
        <IntegrationsMarquee />
        <Stats />
        <FinalCTA />
      </main>
      <Footer />
      <ChatLauncher />
      <CookieBanner />
    </>
  );
}
