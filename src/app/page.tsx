import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { MobileCta } from "@/components/mobile-cta";
import { JsonLd } from "@/components/json-ld";
import { DraftBar } from "@/components/draft-bar";
import { Hero } from "@/components/sections/hero";
import { Statement } from "@/components/sections/statement";
import { KineticLine } from "@/components/sections/kinetic-line";
import { Prices } from "@/components/sections/prices";
import { Works } from "@/components/sections/works";
import { Reviews } from "@/components/sections/reviews";
import { Visit } from "@/components/sections/visit";

export default function Home() {
  return (
    <>
      <JsonLd />
      <DraftBar />
      <Nav />
      <main id="top">
        <Hero />
        <KineticLine />
        <Statement />
        <Works />
        <Prices />
        <Reviews />
        <Visit />
      </main>
      <Footer />
      <MobileCta />
    </>
  );
}
