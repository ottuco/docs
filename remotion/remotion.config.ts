import { Config } from "@remotion/cli/config";

// The docs' own static/ folder is Remotion's public folder, so a slide's
// `image: "img/business/…"` is the same file the pages show. Nothing is copied.
Config.setPublicDir("../static");

// Size levers for clips that are committed (see README, "Size and hosting"):
// a higher CRF gives a smaller file. Clips are silent by design.
Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setCrf(28);
Config.setOverwriteOutput(true);
