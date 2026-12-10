import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

export const alt = `${brand.name}: ${brand.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social share image. Uses the text wordmark until the official logo is supplied. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#080D19", padding: 72, color: "#F8FAFC" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>
          Prixa<span style={{ color: "#6488FF", marginLeft: 12 }}>Media</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{brand.tagline}</div>
          <div style={{ marginTop: 28, fontSize: 32, color: "#A0AEC0" }}>Personal Branding · Digital Marketing · Web Development · Business Automation</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#A0AEC0" }}>
          <span>{brand.domainLabel}</span>
          <span>Chennai, Tamil Nadu</span>
        </div>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 10, display: "flex", background: "linear-gradient(90deg, #2453E6, #A5C7FF)" }} />
      </div>
    ),
    size,
  );
}
