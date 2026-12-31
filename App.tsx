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

export const STUDIO_VIDEOS = [
  {
    id: "royal-carriage",
    title: "Royal Carriage Scene",
    duration: "0:15",
    url: "https://res.cloudinary.com/p6xurqnl/video/upload/v1798727439/taaft-video-c79894cc-9fbf-4a30-b717-2550d918bf31.mp4",
  },
  {
    id: "village-market",
    title: "Village Market Scene",
    duration: "0:23",
    url: "https://res.cloudinary.com/p6xurqnl/video/upload/v1798669816/taaft-video-ac7ab0f5-c722-42cb-b094-d40e728ea676.mp4",
  },
  {
    id: "fire-cage",
    title: "Fire Cage Scene",
    duration: "0:15",
    url: "https://res.cloudinary.com/p6xurqnl/video/upload/v1798669820/taaft-video-61832cae-203f-42da-997e-48369f2c5cce.mp4",
  },
];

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
