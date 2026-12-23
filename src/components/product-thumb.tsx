import { Icon } from "@/components/ui/icon";

/**
 * A product's image, or a deliberate stand-in for one.
 *
 * Most products have no photo yet, and an empty grey block reads as a broken
 * picture that dominates the card. The stand-in keeps the same box a photo would
 * occupy, so the grid stays even, but it says what it is: the seller's initial on
 * the brand surface, with the store's name underneath. Same treatment everywhere a
 * product is listed, so a card never looks half-built.
 */
export function ProductThumb({
  src,
  name,
  store,
  height = 140,
  radius = 10,
  large = false,
}: {
  src?: string | null;
  name: string;
  store?: string | null;
  height?: number;
  radius?: number;
  large?: boolean;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        style={{ width: "100%", height, objectFit: "cover", borderRadius: radius, display: "block" }}
      />
    );
  }

  const initial = (store || name || "ت").trim().slice(0, 1);

  return (
    <div className="gx-thumb" style={{ height, borderRadius: radius }}>
      <span className="gx-thumb-initial" aria-hidden="true" style={large ? { fontSize: 44 } : undefined}>
        {initial}
      </span>
      {store ? <span className="gx-thumb-store">{store}</span> : null}
      <span className="gx-thumb-note">
        <Icon name="box" size={14} /> لا توجد صورة بعد
      </span>
    </div>
  );
}
