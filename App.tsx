import { useState } from "react";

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
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Generation failed.");
      }

      setResult(data?.url || data?.videoUrl || data?.message || JSON.stringify(data));
    } catch (err: any) {
      setError(err?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight">Eric Movie Studio</h1>
          <p className="mt-2 text-zinc-400">Featured Scenes & AI Generator</p>
        </header>

        {/* Generate Form */}
        <section className="mx-auto mb-12 max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <form onSubmit={handleGenerate} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the scene you want to generate..."
              className="flex-1 rounded-lg border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Generating..." : "Generate"}
            </button>
          </form>

          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
          {result && (
            <div className="mt-4 rounded-lg border border-zinc-700 bg-black p-3 text-sm">
              {result.startsWith("http") ? (
                <video
                  src={result}
                  controls
                  playsInline
                  className="aspect-video w-full rounded-lg bg-black"
                />
              ) : (
                <p className="break-words text-zinc-300">{result}</p>
              )}
            </div>
          )}
        </section>

        {/* Featured Videos */}
        <main className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {STUDIO_VIDEOS.map((video) => (
            <article
              key={video.id}
              className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 p-3"
            >
              <video
                src={video.url}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded-lg bg-black"
              />
              <div className="mt-3 flex items-center justify-between text-sm">
                <h2 className="font-medium text-white">{video.title}</h2>
                <span className="text-zinc-400">{video.duration}</span>
              </div>
            </article>
          ))}
        </main>
      </div>
    </div>
  );
}
