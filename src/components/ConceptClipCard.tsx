import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play, RotateCcw } from "lucide-react";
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
   with nothing drawn over it, hence the min-height and no overlay once it's loaded.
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
    <>
      <h2>See it in real life</h2>
      <p className="cs-lede">{clip.setup}</p>

      <div className="cs-clip">
        {status === "playing" ? (
          <iframe
            ref={iframeRef}
            src={embedUrl(clip)}
            title={`Clip from ${clip.title}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            // YouTube refuses to play embeds that don't identify the site.
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : status === "ended" ? (
          <>
            <p>That&apos;s the clip.</p>
            <button ref={replayRef} type="button" className="rz-btn" onClick={() => setStatus("playing")}>
              <RotateCcw aria-hidden="true" /> Watch again
            </button>
          </>
        ) : (
          <>
            <button type="button" className="rz-btn" onClick={() => setStatus("playing")}>
              <Play aria-hidden="true" /> Play clip ({clip.end - clip.start} seconds)
            </button>
            <p className="cs-small">
              Plays from YouTube, which will receive some data about your visit, like your IP address.
            </p>
          </>
        )}
      </div>

      <a
        href={`https://www.youtube.com/watch?v=${clip.youtubeId}&t=${clip.start}s`}
        target="_blank"
        rel="noopener noreferrer"
        className="cs-clip-source"
      >
        <span>{clip.title}, {clip.channel} on YouTube</span>
        <ExternalLink aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>

      <p className="cs-counter">{clip.takeaway}</p>
    </>
  );
};
