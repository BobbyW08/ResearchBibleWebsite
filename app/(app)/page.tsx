import Header from "@/components/marketing/header";
import Hero from "@/components/marketing/hero";
import StartHere from "@/components/marketing/start-here";
import QuickCredential from "@/components/marketing/quick-credential";
import GuideLibraryCta from "@/components/marketing/guide-library-cta";
import Faq from "@/components/marketing/faq";
import FinalCallCta from "@/components/marketing/final-call-cta";
import Footer from "@/components/marketing/footer";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Header logoAnimatesIn />
      <main className="flex-1 flex flex-col">
        <Hero />
        <StartHere />
        <QuickCredential />
        <GuideLibraryCta />
        <Faq />
        <FinalCallCta />
      </main>
      <Footer />
    </div>
  );
}
