import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { MobileCta } from "@/components/mobile-cta";
import { JsonLd } from "@/components/json-ld";
import { DraftBar } from "@/components/draft-bar";
import { Announcement } from "@/components/announcement";
import { DemoAnnouncement } from "@/components/demo-announcement";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { Hero } from "@/components/sections/hero";
import { Statement } from "@/components/sections/statement";
import { KineticLine } from "@/components/sections/kinetic-line";
import { Prices } from "@/components/sections/prices";
import { Works } from "@/components/sections/works";
import { News } from "@/components/sections/news";
import { Reviews } from "@/components/sections/reviews";
import { Visit } from "@/components/sections/visit";
import { getPosts, getServiceGroups, getSettings } from "@/lib/content";
import { splitForBooking } from "@/lib/services";

export default async function Home() {
  const [groups, settings, posts] = await Promise.all([getServiceGroups(), getSettings(), getPosts(3)]);

  return (
    <>
      <a href="#inhalt" className="skip-link">
        Zum Inhalt springen
      </a>
      <JsonLd />
      <DraftBar />
      {settings.announcement_active && settings.announcement && <Announcement text={settings.announcement} />}
      {!ADMIN_LIVE && <DemoAnnouncement />}
      <Nav withNews={posts.length > 0} />
      <main id="top">
        <span id="inhalt" tabIndex={-1} className="sr-only">
          Inhalt
        </span>
        <Hero services={splitForBooking(groups)} />
        <KineticLine />
        <Statement />
        <Works />
        <Prices groups={groups} />
        {posts.length > 0 && <News posts={posts} />}
        <Reviews index={posts.length > 0 ? "04" : "03"} />
        <Visit index={posts.length > 0 ? "05" : "04"} />
      </main>
      <Footer />
      <MobileCta />
    </>
  );
}
