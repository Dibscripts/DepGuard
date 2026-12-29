
import { Header } from "@/components/navigation/header";
import { Hero } from "@/components/homepage/hero";
import { TechnologyStrip } from "@/components/homepage/technology-strip";
import { ProblemSection } from "@/components/homepage/problem-section";
import { WorkflowSection } from "@/components/homepage/workflow-section";
import { FeaturesSection } from "@/components/homepage/features-section";
import {ProductPreview} from "@/components/homepage/product-preview";
import { EcosystemsSection } from "@/components/homepage/ecosystems-section";
import { SecuritySection } from "@/components/homepage/security-section";
import { FAQSection } from "@/components/homepage/faq-section";
import { FinalCTA } from "@/components/homepage/final-cta";
import { Footer } from "@/components/navigation/footer";


export default function Home() {
  return (
    <>
      <Header />

      <main>
        <Hero />
        <TechnologyStrip />
        <ProblemSection />
        <FeaturesSection />
        <WorkflowSection />
        <ProductPreview />
        <EcosystemsSection />
        <SecuritySection />
        <FAQSection />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
