import { ImageResponse } from "next/og";
import { CallLogIcon } from "@/lib/callLogIcon";

export function generateImageMetadata() {
  return [
    { id: "192", contentType: "image/png", size: { width: 192, height: 192 }, alt: "Call Log" },
    { id: "512", contentType: "image/png", size: { width: 512, height: 512 }, alt: "Call Log" },
  ];
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const iconId = await id;
  const size = iconId === "512" ? 512 : 192;
  return new ImageResponse(<CallLogIcon size={size} />, { width: size, height: size });
}
