import logoAsset from "@/assets/rebien-logo.png.asset.json";

export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <img
      src={logoAsset.url}
      alt="ReBien"
      className={className}
      draggable={false}
    />
  );
}
