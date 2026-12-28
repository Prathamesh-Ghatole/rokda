import type { MetadataRoute } from "next";

/** Lets iPhone and desktop users add Rokda to their home screen as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rokda",
    short_name: "Rokda",
    start_url: "/home",
    display: "standalone",
    background_color: "#9c1458",
    theme_color: "#ffffff",
    icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
