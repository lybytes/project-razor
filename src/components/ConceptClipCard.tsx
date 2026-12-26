import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ConceptClip } from "@/data/concepts";
import { loadYouTubeApi, YT_ENDED } from "@/lib/youtubeApi";

const embedUrl = (clip: ConceptClip) => {
  const params = new URLSearchParams({
    start: String(clip.start),
    end: String(clip.end),
    autoplay: "1",
    cc_load_policy: "1",
    playsinline: "1",
    rel: "0",
    enablejsapi: "1",
    origin: window.location.origin,
  });
  return `https://www.youtube-nocookie.com/embed/${clip.youtubeId}?${params}`;
};

/* A short real-world clip on a Learn card. Nothing is requested from YouTube
   (not even a thumbnail) until the learner presses play, and the card can
   always be skipped. YouTube requires the player to be at least 200px tall
   with nothing drawn over it, hence min-h and no overlay once it's loaded.
   When the clip ends, or someone skips past it, the player is removed so the
   lesson doesn't turn into the full video. If the player API can't load, the
   embed's own `end` still stops playback. */
export const ConceptClipCard = ({ clip }: { clip: ConceptClip }) => {
  const [status, setStatus] = useState<"idle" | "playing" | "ended">("idle");
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (status !== "playing" || !iframe) return;
    let active = true;
    let timer: number | undefined;

    const finish = () => {
      if (!active) return;
      active = false;
      window.clearInterval(timer);
      hadFocus.current = document.activeElement === iframe;
      setStatus("ended");
    };

    loadYouTubeApi()
      .then(YT => {
        if (!active) return;
        new YT.Player(iframe, {
          events: {
            onReady: ({ target }) => {
              if (!active) return;
              timer = window.setInterval(() => {
                if (target.getCurrentTime() >= clip.end) finish();
              }, 250);
            },
            onStateChange: ({ data }) => {
              if (data === YT_ENDED) finish();
            },
          },
        });
      })
      .catch(() => { /* the embed's own end time still applies */ });

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [status, clip.end]);

  // Keyboard users were inside the player that just went away.
  useEffect(() => {
    if (status === "ended" && hadFocus.current) replayRef.current?.focus();
  }, [status]);

  return (
    <div className="flex-1">
      <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-3">See it in real life</h3>
      <p className="text-base sm:text-lg text-foreground/85 leading-relaxed mb-4">{clip.setup}</p>

      <div className="w-full aspect-video min-h-[200px] rounded-lg overflow-hidden bg-muted/40">
        {status === "playing" ? (
          <iframe
            ref={iframeRef}
            src={embedUrl(clip)}
            title={`Clip from ${clip.title}`}
            className="w-full h-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            // YouTube refuses to play embeds that don't identify the site.
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : status === "ended" ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center gap-3 p-4">
            <p className="text-base text-foreground/85">That&apos;s the clip.</p>
            <Button ref={replayRef} variant="outline" size="lg" onClick={() => setStatus("playing")}>
              <RotateCcw className="w-4 h-4 mr-2" /> Watch again
            </Button>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center gap-3 p-4">
            <Button size="lg" onClick={() => setStatus("playing")}>
              <Play className="w-4 h-4 mr-2" /> Play clip ({clip.end - clip.start} seconds)
            </Button>
            <p className="text-sm text-muted-foreground max-w-xs">
              Plays from YouTube, which will receive some data about your visit, like your IP address.
            </p>
          </div>
        )}
      </div>

      <a
        href={`https://www.youtube.com/watch?v=${clip.youtubeId}&t=${clip.start}s`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 min-h-11 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <span>{clip.title}, {clip.channel} on YouTube</span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>

      <p className="mt-2 rounded-lg bg-muted/40 px-4 py-3 text-base text-foreground/90 leading-relaxed">{clip.takeaway}</p>
    </div>
  );
};
