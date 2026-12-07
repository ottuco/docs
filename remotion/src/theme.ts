import { loadFont } from "@remotion/google-fonts/Poppins";

// Poppins, the docs' font, loaded into every render (the render waits for it),
// so a clip looks the same on any machine, Poppins installed or not.
const poppins = loadFont("normal", { weights: ["400", "500", "700"], subsets: ["latin"] });

// Ottu colours for the clips: orange, blue and charcoal from the Ottu brand
// page, the greys from the docs site (src/css/custom.css).
export const ottu = {
  /** Ottu orange. Labels and accents. */
  primary: "#F57D2D",
  /** Ottu blue: replies and results, as in the React Flow diagrams. */
  info: "#1983BC",
  /** Ottu charcoal: headings and body text. */
  ink: "#302F37",
  muted: "#6B7280",
  background: "#FAFAFA",
  surface: "#FFFFFF",
  border: "#E5E7EB",
  fontFamily: `${poppins.fontFamily}, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`,
};

/** Default frame size and rate of a clip. A clip can set its own width and height. */
export const VIDEO = { width: 1280, height: 720, fps: 30 };
