type MetaPixel = (
  command: "init" | "track",
  eventOrPixelId: string,
  parameters?: Record<string, unknown>,
) => void;

declare global {
  interface Window {
    fbq?: MetaPixel;
  }
}

const pixelId = import.meta.env["VITE_META_PIXEL_ID"] as string | undefined;
let ready: Promise<void> | null = null;

export function initializeMetaPixel(): Promise<void> {
  if (!pixelId || !/^\d{5,20}$/.test(pixelId)) return Promise.resolve();
  if (ready) return ready;

  ready = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    script.onload = () => {
      if (!window.fbq) {
        ready = null;
        reject(new Error("Meta Pixel unavailable"));
        return;
      }
      window.fbq("init", pixelId);
      resolve();
    };
    script.onerror = () => {
      ready = null;
      reject(new Error("Meta Pixel failed to load"));
    };
    document.head.appendChild(script);
  });

  return ready;
}
