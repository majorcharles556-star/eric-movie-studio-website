import { useState } from "react";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { TeaserModal } from "./components/TeaserModal";
import { Studio } from "./components/Studio";
import { Acts } from "./components/Acts";
import { Gallery } from "./components/Gallery";
import { Timeline } from "./components/Timeline";
import { Continuity } from "./components/Continuity";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";

export default function App() {
  const [teaserOpen, setTeaserOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-ink-950 text-bone-100">
      {/* Cinematic overlays */}
      <div className="grain" aria-hidden />
      <div className="vignette" aria-hidden />

      <Nav />
      <main>
        <Hero onPlay={() => setTeaserOpen(true)} />
        <Studio />
        <Acts />
        <Gallery />
        <Timeline />
        <Continuity />
        <Contact />
      </main>
      <Footer />

      <TeaserModal open={teaserOpen} onClose={() => setTeaserOpen(false)} />
    </div>
  );
}
import { useState } from "react";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { TeaserModal } from "./components/TeaserModal";
import { Studio } from "./components/Studio";
import { Acts } from "./components/Acts";
import { Gallery } from "./components/Gallery";
import { Timeline } from "./components/Timeline";
import { Continuity } from "./components/Continuity";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";

export default function App() {
  const [teaserOpen, setTeaserOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-ink-950 text-bone-100">
      {/* Cinematic overlays */}
      <div className="grain" aria-hidden />
      <div className="vignette" aria-hidden />

      <Nav />
      <main>
        <Hero onPlay={() => setTeaserOpen(true)} />
        <Studio />
        <Acts />
        <Gallery />
        <Timeline />
        <Continuity />
        <Contact />
      </main>
      <Footer />

      <TeaserModal open={teaserOpen} onClose={() => setTeaserOpen(false)} />
    </div>
  );
}
