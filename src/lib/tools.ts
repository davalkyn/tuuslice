import type { ShapeName } from "./shapes";
export const TOOLS: { href: string; name: string; blurb: string; shape: ShapeName }[] = [
  { href: "/tools/stream-settings/", name: "Stream settings", blurb: "Turn your upload speed into a bitrate, resolution and frame rate that won't drop frames.", shape: "plus" },
  { href: "/tools/clip-crop/", name: "Clip crop", blurb: "Get the exact crop for 9:16, 1:1 or 4:5, with a ready-to-paste ffmpeg filter.", shape: "pad" },
  { href: "/tools/stream-times/", name: "Stream times", blurb: "Post one start time that shows correctly for every viewer, including Discord timestamps.", shape: "ring" },
];
