// Minimal typing and on-demand loader for YouTube's IFrame Player API. Only
// call this after the learner has pressed play: it makes a request to YouTube.

export interface YouTubePlayer {
  getCurrentTime: () => number;
}

interface YouTubeApi {
  Player: new (
    iframe: HTMLIFrameElement,
    options: {
      events: {
        onReady?: (e: { target: YouTubePlayer }) => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: Partial<YouTubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YT_ENDED = 0;

let loading: Promise<YouTubeApi> | null = null;

export const loadYouTubeApi = (): Promise<YouTubeApi> => {
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTubeApi);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = null; // allow another try on the next play
      script.remove();
      reject(new Error("YouTube player API failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
};
