import { useRef, useState } from "react";

export const STUDIO_VIDEOS = [
  {
    id: "royal-carriage",
    title: "Royal Carriage Scene",
    duration: "0:15",
    url: "https://res.cloudinary.com/p6xurqni/video/upload/v1798727439/taaft-video-c79894cc-9fbf-4a30-b717-2550d918bf31.mp4",
  },
  {
    id: "fire-cage",
    title: "Fire Cage Scene",
    duration: "0:15",
    url: "https://res.cloudinary.com/p6xurqni/video/upload/v1798669820/taaft-video-61832cae-203f-42da-997e-48369f2c5cce.mp4",
  },
  {
    id: "village-market",
    title: "Village Market Scene",
    duration: "0:23",
    url: "https://res.cloudinary.com/p6xurqni/video/upload/v1798669816/taaft-video-ac7ab0f5-c722-42cb-b094-d40e728ea676.mp4",
  },
];

type GeneratedClip = {
  index: number;
  url: string;
  promptUsed: string;
};

type TargetDuration = 30 | 60;
type AspectRatio = "16:9" | "9:16";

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
  const [targetSeconds, setTargetSeconds] = useState<TargetDuration>(30);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>("");

  const [generating, setGenerating] = useState(false);
  const [merging, setMerging] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [clips, setClips] = useState<GeneratedClip[]>([]);
  const [mergedVideoUrl, setMergedVideoUrl] = useState<string | null>(null);

  const cancelBatchRef = useRef(false);
  const clipCount = targetSeconds === 60 ? 12 : 6;

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImageName(file.name);
    const dataUrl = await fileToDataUrl(file);
    setImageDataUrl(dataUrl);
  }

  async function generateSingleClip(
    clipNumber: number,
    total: number,
    basePrompt: string,
    refImage: string
  ) {
    const shotPrompt =
      total === 1
        ? basePrompt
        : `${basePrompt} (Shot ${clipNumber} of ${total}, smooth cinematic continuity)`;

    const submitRes = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: shotPrompt,
        imageUrl: refImage,
        aspectRatio,
      }),
    });

    const submitData = await submitRes.json();
    if (!submitRes.ok) {
      throw new Error(submitData?.error || `Clip ${clipNumber} failed to start.`);
    }

    const requestId = submitData.requestId;
    const model = submitData.model;

    for (let i = 0; i < 36; i++) {
      if (cancelBatchRef.current) {
        throw new Error("Generation stopped by user.");
      }
      await sleep(5000);
      setStatusText(`Rendering clip ${clipNumber} of ${total}...`);

      const pollRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, model }),
      });

      const pollData = await pollRes.json();
      if (!pollRes.ok) {
        throw new Error(pollData?.error || `Clip ${clipNumber} polling failed.`);
      }

      if (pollData.status === "COMPLETED") {
        if (!pollData.videoUrl) {
          throw new Error(`Clip ${clipNumber} completed without a video URL.`);
        }
        return {
          index: clipNumber,
          url: pollData.videoUrl as string,
          promptUsed: shotPrompt,
        };
      }
    }

    throw new Error(`Clip ${clipNumber} timed out while rendering.`);
  }

  async function handleGenerateBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || !imageDataUrl) return;

    cancelBatchRef.current = false;
    setGenerating(true);
    setError(null);
    setMergedVideoUrl(null);
    setClips([]);

    const collected: GeneratedClip[] = [];

    try {
      for (let i = 1; i <= clipCount; i++) {
        setStatusText(`Submitting clip ${i} of ${clipCount} (${targetSeconds}s sequence)...`);
        const clip = await generateSingleClip(i, clipCount, prompt.trim(), imageDataUrl);
        collected.push(clip);
        setClips([...collected]);
      }
      setStatusText(`Done! ${collected.length} clips ready. Tap Merge Clips to combine them.`);
    } catch (err: any) {
      setError(err?.message || "Batch generation failed.");
      setStatusText(null);
    } finally {
      setGenerating(false);
    }
  }

  async function handleMergeClips() {
    if (clips.length < 2) {
      setError("Generate at least 2 clips before merging.");
      return;
    }

    setMerging(true);
    setError(null);
    setStatusText("Loading browser video merger...");

    try {
      if (typeof crossOriginIsolated !== "undefined" && !crossOriginIsolated) {
        throw new Error(
          "Mobile browser merge is unavailable without cross-origin isolation headers. Download your clips in order to stitch them in CapCut, or add a server merge endpoint."
        );
      }

      const importer = new Function("pkg", "return import(pkg);") as (pkg: string) => Promise<any>;
      const ffmpegMod = await importer("@ffmpeg/ffmpeg");
      const utilMod = await importer("@ffmpeg/util");

      const ffmpeg = new ffmpegMod.FFmpeg();
      await ffmpeg.load();

      const listLines: string[] = [];
      for (let i = 0; i < clips.length; i++) {
        setStatusText(`Preparing clip ${i + 1} of ${clips.length} for merge...`);
        const fileName = `clip_${i}.mp4`;
        const data = await utilMod.fetchFile(clips[i].url);
        await ffmpeg.writeFile(fileName, data);
        listLines.push(`file '${fileName}'`);
      }

      await ffmpeg.writeFile("list.txt", listLines.join("\n"));
      setStatusText("Merging clips into one MP4...");
      await ffmpeg.exec(["-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "merged.mp4"]);

      const mergedData = await ffmpeg.readFile("merged.mp4");
      const blob = new Blob([mergedData], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);

      setMergedVideoUrl(url);
      setStatusText("Merged video is ready!");
    } catch (err: any) {
      setError(
        err?.message ||
          "Could not merge in this browser. Your individual clips are still saved below."
      );
      setStatusText(null);
    } finally {
      setMerging(false);
    }
  }

  return (
    <div className="min-h-screen bg-black px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight">Eric Movie Studio</h1>
          <p className="mt-2 text-zinc-400">
            30s / 60s Multi-Clip Sequence Generator, Merger &amp; Featured Reels
          </p>
        </header>

        <section className="mx-auto mb-12 max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <form onSubmit={handleGenerateBatch} className="space-y-4">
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the scene & camera movement..."
                  className="w-full rounded-lg border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white focus:outline-none"
                />
              </div>

              <select
                value={targetSeconds}
                onChange={(e) => setTargetSeconds(Number(e.target.value) as TargetDuration)}
                disabled={generating || merging}
                className="rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value={30}>30s (6 clips)</option>
                <option value={60}>60s (12 clips)</option>
              </select>

              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                disabled={generating || merging}
                className="rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none"
              >
                <option value="16:9">Landscape (16:9)</option>
                <option value="9:16">Portrait (9:16)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={generating || merging || !prompt.trim() || !imageDataUrl}
                className="rounded-lg bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generating ? `Generating (${clips.length}/${clipCount})...` : `Generate ${targetSeconds}s`}
              </button>

              {generating && (
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
                  }}
                  className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-800"
                >
                  Stop
                </button>
              )}

              <button
                type="button"
                onClick={handleMergeClips}
                disabled={generating || merging || clips.length < 2}
                className="rounded-lg border border-zinc-600 bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {merging ? "Merging..." : `Merge Clips (${clips.length})`}
              </button>
            </div>
          </form>

          {statusText && <p className="mt-3 text-sm text-zinc-300">{statusText}</p>}
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

          {mergedVideoUrl && (
            <div className="mt-5 rounded-lg border border-zinc-700 bg-black p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-white">Merged Sequence</span>
                <a
                  href={mergedVideoUrl}
                  download={`eric-movie-${targetSeconds}s.mp4`}
                  className="rounded bg-white px-3 py-1 text-xs font-semibold text-black"
                >
                  Download Merged MP4
                </a>
              </div>
              <video
                src={mergedVideoUrl}
                controls
                playsInline
                className={`${
                  aspectRatio === "9:16" ? "mx-auto aspect-[9/16] max-h-96" : "aspect-video"
                } w-full rounded-lg bg-black`}
              />
            </div>
          )}

          {clips.length > 0 && (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-medium text-zinc-300">
                Generated Clips ({clips.length}/{clipCount})
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {clips.map((clip) => (
                  <div
                    key={clip.index}
                    className="rounded-lg border border-zinc-800 bg-black p-2.5"
                  >
                    <video
                      src={clip.url}
                      controls
                      playsInline
                      preload="metadata"
                      className={`${
                        aspectRatio === "9:16" ? "mx-auto aspect-[9/16] max-h-96" : "aspect-video"
                      } w-full rounded bg-zinc-950`}
                    />
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-zinc-300">Clip {clip.index}</span>
                      <a
                        href={clip.url}
                        download={`clip-${clip.index}.mp4`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-white underline"
                      >
                        Download
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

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
