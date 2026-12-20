

"use client";

import { useRef, useState } from "react";

const API_URL = "http://localhost:3001/api/videos";

type VideoResult = {
  status?: string;
  url?: string;
  message?: string;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [generationMode, setGenerationMode] = useState<"text" | "image">("text");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState("");
  const [duration, setDuration] = useState("8");
  const [activeTab, setActiveTab] = useState("Create");
  const [message, setMessage] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoStatus, setVideoStatus] = useState("");
  const [isChecking, setIsChecking] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (file?: File) => {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setMessage("Please select a PNG, JPG or WEBP image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Image must be smaller than 10 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setImagePreview(reader.result as string);
      setImageName(file.name);
      setMessage("");
    };

    reader.readAsDataURL(file);
  };

  const checkVideoStatus = async (id: string) => {
    setIsChecking(true);
    setVideoStatus("Checking rendering status...");

    try {
      for (let attempt = 0; attempt < 60; attempt++) {
        const response = await fetch(
          `${API_URL}/${encodeURIComponent(id)}`
        );

        const data: VideoResult = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not check video status.");
        }

        const status = data.status?.toLowerCase();

        setVideoStatus(`Rendering status: ${status || "processing"}`);

        if (status === "done") {
          if (!data.url) {
            throw new Error("Rendering finished, but no video URL was returned.");
          }

          setVideoUrl(data.url);
          setMessage("Your video has been rendered successfully!");
          setVideoStatus("Completed");
          return;
        }

        if (status === "error" || status === "timeout") {
          throw new Error(data.message || `Video rendering ${status}.`);
        }

        await new Promise((resolve) => setTimeout(resolve, 5000));
      }

      setVideoStatus("Still processing. Check again later.");
      setMessage("Your video is taking longer than expected. Your project ID has been saved.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Status check failed."
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setMessage("Please describe the video you want to create.");
      return;
    }

    if (generationMode === "image") {
      setMessage("Image-to-video is not connected yet. Select Text to Video.");
      return;
    }

    const confirmed = window.confirm(
      "This will submit a video rendering request to JSON2Video. It may consume credits. Do you want to continue?"
    );

    if (!confirmed) return;

    setIsGenerating(true);
    setMessage("Submitting your video project...");
    setProjectId("");
    setVideoUrl("");
    setVideoStatus("");

    try {
      const response = await fetch(`${API_URL}/render`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          duration: Number(duration),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "Unable to create your video project."
        );
      }

      const id = data.project;

      if (!id) {
        throw new Error("JSON2Video did not return a project ID.");
      }

      setProjectId(id);
      setMessage("Project created. Rendering has started.");
      setVideoStatus("Waiting for rendering...");

      await checkVideoStatus(id);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#090b10] text-white flex">
      <aside className="hidden md:flex w-[245px] shrink-0 border-r border-white/[0.07] flex-col bg-[#0d1017]">
        <div className="h-[76px] px-6 flex items-center gap-3 border-b border-white/[0.07]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center font-bold text-lg">
            V
          </div>
          <div>
            <h1 className="font-semibold tracking-tight">Video Studio</h1>
            <p className="text-[10px] text-zinc-500 tracking-[2px] uppercase">
              Creation Suite
            </p>
          </div>
        </div>

        <div className="px-4 pt-8">
          <p className="text-[10px] uppercase tracking-[2px] text-zinc-600 font-semibold px-3 mb-3">
            Workspace
          </p>

          {[
            { name: "Create", icon: "✦" },
            { name: "My videos", icon: "▣" },
            { name: "Explore", icon: "◈" },
          ].map((item) => (
            <button
              key={item.name}
              onClick={() => setActiveTab(item.name)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm mb-1 transition ${
                activeTab === item.name
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/20"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.name}
              {item.name === "Create" && (
                <span className="ml-auto text-[10px] bg-violet-500/20 px-2 py-1 rounded-md">
                  New
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="px-4 pt-9">
          <p className="text-[10px] uppercase tracking-[2px] text-zinc-600 font-semibold px-3 mb-3">
            Preferences
          </p>

          {[
            { name: "Settings", icon: "⚙" },
            { name: "Help & support", icon: "?" },
          ].map((item) => (
            <button
              key={item.name}
              onClick={() => setActiveTab(item.name)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-zinc-400 hover:bg-white/[0.04] hover:text-white"
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </div>

        <div className="mt-auto p-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#141923] p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-xs text-zinc-300">Studio status</span>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              JSON2Video connection configured.
            </p>
            <div className="mt-4 h-1 rounded-full bg-zinc-800 overflow-hidden">
              <div className="w-full h-full bg-violet-500 rounded-full" />
            </div>
            <p className="text-[10px] text-zinc-600 mt-2">
              VIDEO RENDERING
            </p>
          </div>

          <div className="flex items-center gap-3 px-2 pt-5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-sm font-semibold">
              U
            </div>
            <div>
              <p className="text-xs font-medium">My Workspace</p>
              <p className="text-[10px] text-zinc-500">Personal account</p>
            </div>
          </div>
        </div>
      </aside>

      <section className="flex-1 min-w-0">
        <header className="h-[76px] border-b border-white/[0.07] flex items-center justify-between px-5 md:px-8">
          <div>
            <p className="text-xs text-zinc-500">Workspace / {activeTab}</p>
            <h2 className="font-semibold text-sm mt-1">{activeTab}</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 border border-white/[0.08] rounded-full px-3 py-2 text-xs text-zinc-400">
              <span className="w-2 h-2 bg-emerald-400 rounded-full" />
              Backend connected
            </div>
            <button className="w-9 h-9 rounded-full border border-white/10 text-zinc-400 hover:bg-white/5">
              ?
            </button>
          </div>
        </header>

        <div className="max-w-[1450px] mx-auto p-5 md:p-8">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/[0.08] px-3 py-1.5 text-[10px] uppercase tracking-wider text-violet-300 mb-4">
              <span>✦</span>
              JSON2Video Rendering
            </div>

            <h1 className="text-3xl md:text-[38px] font-semibold tracking-tight">
              Turn your ideas into{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">
                videos.
              </span>
            </h1>

            <p className="text-sm text-zinc-500 mt-3">
              Describe your video and render your creation.
            </p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-6">
            <div className="space-y-5">
              <div className="rounded-2xl border border-white/[0.08] bg-[#11151e] overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">
                      Describe your video
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">
                      Choose your creation method.
                    </p>
                  </div>
                  <span className="text-xs text-zinc-600">01 / PROMPT</span>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <button
                      onClick={() => {
                        setGenerationMode("text");
                        setMessage("");
                      }}
                      className={`rounded-xl border p-4 text-left transition ${
                        generationMode === "text"
                          ? "border-violet-500/60 bg-violet-500/10"
                          : "border-white/[0.08] bg-[#0b0e15] hover:bg-white/[0.03]"
                      }`}
                    >
                      <span className="text-xl text-violet-300">✦</span>
                      <p className="text-sm font-semibold mt-2">
                        Text to Video
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">
                        Render videos from text.
                      </p>
                    </button>

                    <button
                      onClick={() => {
                        setGenerationMode("image");
                        setMessage("");
                      }}
                      className={`rounded-xl border p-4 text-left transition ${
                        generationMode === "image"
                          ? "border-violet-500/60 bg-violet-500/10"
                          : "border-white/[0.08] bg-[#0b0e15] hover:bg-white/[0.03]"
                      }`}
                    >
                      <span className="text-xl text-violet-300">▧</span>
                      <p className="text-sm font-semibold mt-2">
                        Image to Video
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">
                        Coming soon.
                      </p>
                    </button>
                  </div>

                  {generationMode === "image" && (
                    <div className="mb-5">
                      <label className="text-xs font-medium text-zinc-300 block mb-3">
                        Reference image
                      </label>

                      {imagePreview ? (
                        <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0b0e15]">
                          <img
                            src={imagePreview}
                            alt="Uploaded reference"
                            className="w-full max-h-[300px] object-contain"
                          />
                          <div className="absolute bottom-0 inset-x-0 bg-black/70 p-3 flex items-center justify-between">
                            <span className="text-xs text-zinc-300 truncate mr-3">
                              {imageName}
                            </span>
                            <button
                              onClick={() => {
                                setImagePreview(null);
                                setImageName("");
                                if (fileInputRef.current) {
                                  fileInputRef.current.value = "";
                                }
                              }}
                              className="text-xs text-red-300 hover:text-red-200 shrink-0"
                            >
                              Remove image
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full min-h-[160px] rounded-xl border border-dashed border-violet-500/30 bg-violet-500/[0.04] hover:bg-violet-500/[0.08] flex flex-col items-center justify-center transition"
                        >
                          <span className="text-3xl text-violet-300 mb-3">
                            ↑
                          </span>
                          <span className="text-sm font-medium text-zinc-200">
                            Upload a reference image
                          </span>
                          <span className="text-xs text-zinc-500 mt-2">
                            PNG, JPG or WEBP · Maximum 10 MB
                          </span>
                        </button>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0])
                        }
                      />
                    </div>
                  )}

                  <label className="text-xs font-medium text-zinc-300 block mb-3">
                    Describe your scene
                  </label>

                  <textarea
                    value={prompt}
                    onChange={(e) => {
                      setPrompt(e.target.value);
                      setMessage("");
                    }}
                    placeholder="Describe the video you want to render..."
                    className="w-full min-h-[190px] resize-y bg-[#0b0e15] border border-white/[0.07] rounded-xl p-5 text-sm leading-7 text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-violet-500/50 transition"
                  />

                  <div className="flex justify-between items-center mt-3">
                    <span className="text-[11px] text-zinc-600">
                      Describe the content of your video.
                    </span>
                    <span className="text-[11px] text-zinc-600">
                      {prompt.length} characters
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#11151e] overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.06]">
                  <h3 className="text-sm font-semibold">Video preview</h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Your rendered video will appear here.
                  </p>
                </div>

                <div className="p-4">
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-[#080a10] border border-white/[0.06] flex flex-col items-center justify-center">
                    {videoUrl ? (
                      <video
                        src={videoUrl}
                        controls
                        playsInline
                        className="absolute inset-0 w-full h-full object-contain bg-black"
                      />
                    ) : (
                      <>
                        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_#6541a5_0%,_transparent_65%)]" />

                        <div className="relative w-16 h-16 rounded-2xl border border-violet-400/20 bg-violet-500/10 flex items-center justify-center text-3xl text-violet-300">
                          {isGenerating || isChecking ? "◌" : "▶"}
                        </div>

                        <p className="relative text-sm font-medium text-zinc-300 mt-5">
                          {isGenerating || isChecking
                            ? "Processing your video..."
                            : "Your canvas is waiting"}
                        </p>

                        <p className="relative text-xs text-zinc-600 mt-2">
                          {videoStatus || "Your rendered video will appear here."}
                        </p>
                      </>
                    )}
                  </div>

                  {videoUrl && (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-4 text-sm text-violet-300 hover:text-violet-200"
                    >
                      Open or download video ↗
                    </a>
                  )}

                  {projectId && (
                    <p className="text-[11px] text-zinc-500 mt-3 break-all">
                      Project ID: {projectId}
                    </p>
                  )}

                  {projectId && !videoUrl && !isChecking && (
                    <button
                      onClick={() => checkVideoStatus(projectId)}
                      className="mt-3 text-xs text-violet-300 hover:text-violet-200"
                    >
                      Check rendering again
                    </button>
                  )}
                </div>
              </div>
            </div>

            <aside className="space-y-5">
              <div className="rounded-2xl border border-white/[0.08] bg-[#11151e] overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.06]">
                  <h3 className="text-sm font-semibold">
                    Rendering settings
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Configure your video output.
                  </p>
                </div>

                <div className="p-5 space-y-6">
                  <div>
                    <label className="text-xs font-medium text-zinc-300 block mb-3">
                      Rendering provider
                    </label>
                    <div className="w-full bg-[#0b0e15] border border-white/10 rounded-xl px-3 py-3 text-sm text-zinc-200">
                      JSON2Video
                    </div>
                    <p className="text-[10px] text-zinc-600 mt-2">
                      Video rendering and composition service.
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-zinc-300 block mb-3">
                      Video duration
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "8 sec", value: "8" },
                        { label: "15 sec", value: "15" },
                        { label: "30 sec", value: "30" },
                      ].map((item) => (
                        <button
                          key={item.value}
                          onClick={() => setDuration(item.value)}
                          className={`rounded-xl border py-3 text-xs transition ${
                            duration === item.value
                              ? "border-violet-500/60 bg-violet-500/10 text-violet-300"
                              : "border-white/[0.08] text-zinc-400 hover:bg-white/[0.04]"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-white/[0.07] pt-5 space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Generation mode</span>
                      <span className="text-zinc-300">
                        {generationMode === "text" ? "Text to Video" : "Image to Video"}
                      </span>
                    </div>

                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Duration</span>
                      <span className="text-zinc-300">{duration} seconds</span>
                    </div>

                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">Provider</span>
                      <span className="text-zinc-300">JSON2Video</span>
                    </div>
                  </div>

                  <button
                    onClick={handleGenerate}
                    disabled={isGenerating || isChecking}
                    className="w-full rounded-xl py-4 bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold shadow-lg shadow-violet-900/20 transition"
                  >
                    {isGenerating || isChecking
                      ? "Processing..."
                      : "✦ Generate video"}
                  </button>

                  {message && (
                    <p className="text-xs text-violet-300 text-center leading-relaxed break-words">
                      {message}
                    </p>
                  )}

                  <p className="text-[10px] text-zinc-600 text-center leading-relaxed">
                    Rendering requests may consume your JSON2Video credits.
                    Confirm before submitting.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-violet-500/15 bg-violet-500/[0.05] p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-violet-300">✦</span>
                  <h3 className="text-xs font-semibold">Creative tip</h3>
                </div>
                <p className="text-xs text-zinc-400 leading-6">
                  Describe the subject, environment, camera movement,
                  lighting and visual style to plan your video.
                </p>
              </div>
            </aside>
          </div>

          <footer className="border-t border-white/[0.06] mt-10 pt-5 flex flex-col sm:flex-row justify-between gap-2 text-[10px] text-zinc-600">
            <span>AI VIDEO STUDIO © 2026</span>
            <span>Video rendering powered by JSON2Video</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
