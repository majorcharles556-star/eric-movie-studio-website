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

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImageName(file.name);
    const dataUrl = await fileToDataUrl(file);
    setImageDataUrl(dataUrl);
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || !imageDataUrl) return;

    setLoading(true);
    setError(null);
    setVideoUrl(null);
    setStatusText("Submitting to queue...");

    try {
      const submitRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          imageUrl: imageDataUrl,
        }),
      });

      const submitData = await submitRes.json();
      if (!submitRes.ok) {
        throw new Error(submitData?.error || "Failed to start generation.");
      }

      const requestId = submitData.requestId;
      const model = submitData.model;

      // Poll up to ~3 minutes
      for (let i = 0; i < 36; i++) {
        await sleep(5000);
        setStatusText("Rendering video...");

        const pollRes = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId, model }),
        });

        const pollData = await pollRes.json();
        if (!pollRes.ok) {
          throw new Error(pollData?.error || "Polling failed.");
        }

        if (pollData.status === "COMPLETED") {
          if (!pollData.videoUrl) {
            throw new Error("Completed, but no video URL was returned.");
          }
          setVideoUrl(pollData.videoUrl);
          setStatusText(null);
          return;
        }
      }

      throw new Error("Timed out waiting for video. Try a shorter prompt or smaller image.");
    } catch (err: any) {
      setError(err?.message || "Something went wrong.");
      setStatusText(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight">Eric Movie Studio</h1>
          <p className="mt-2 text-zinc-400">Image-to-Video Generator & Featured Reels</p>
        </header>

        {/* Image Upload + Prompt Generator */}
        <section className="mx-auto mb-12 max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-200">
                Upload Reference Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="block w-full cursor-pointer rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-zinc-300 file:mr-4 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-black"
              />
              {imageDataUrl && (
                <div className="mt-3 flex items-center gap-3">
                  <img
                    src={imageDataUrl}
                    alt={imageName || "Uploaded preview"}
                    className="h-20 w-28 rounded-lg border border-zinc-700 object-cover"
                  />
                  <span className="truncate text-xs text-zinc-400">{imageName}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe how the scene should move..."
                className="flex-1 rounded-lg border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !prompt.trim() || !imageDataUrl}
                className="rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Generating..." : "Generate"}
              </button>
            </div>
          </form>

          {statusText && <p className="mt-3 text-sm text-zinc-300">{statusText}</p>}
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

          {videoUrl && (
            <div className="mt-4 overflow-hidden rounded-lg border border-zinc-700 bg-black p-2">
              <video
                src={videoUrl}
                controls
                playsInline
                autoPlay
                className="aspect-video w-full rounded-lg bg-black"
              />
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
