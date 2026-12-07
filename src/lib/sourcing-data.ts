export type Supply = { kind: "stock"; units: number } | { kind: "out" } | { kind: "gap" };

export type SearchTerm = {
  term: string;
  /** Searches in the last 30 / 90 days. */
  s30: number;
  s90: number;
  /** Same-length period before, for the trend. 0 = new this period. */
  prev30: number;
  prev90: number;
  supply: Supply;
};

const TERMS = `iphone 17|ipad|iphone 16|iphone|ps5|iphone 17 pro|iphone 17e|iphone 15|samsung s26|ps5 console|s26|s26 ultra|playstation 5|samsung|a57|xbox series x|samsung a57|iphone 16e|iphone 16 pro max|samsung s25|iphone 17 pro max|iphone 14|s25|airpods|pokemon|iphone 16 pro|apple watch|macbook neo|iphone 15 pro|macbook|samsung s26 ultra|s25 ultra|macbook air|apple|iphone 13|xbox|ipad a16|samsung galaxy s26|lego|laptop|samsung a17|playstation 5 console|garmin|ps5 pro|mac mini|s24|ipad 11|samsung galaxy s25|iphone duo|17e|samsung s25 ultra|iphone 15 pro max|ipad air|samsung a56|iphone air|samsung a37|nintendo switch 2|a37|samsung phones|samsung s24|a56|samsung phone|iphone 16 pro max 256gb|tablet|ipad mini|macbook pro|samsung galaxy s26 ultra|google pixel|i phone|samsung galaxy a57|xbox series s|apple ipad|iphone 12|a17|samsung galaxy|neo|switch 2|s24 ultra|nintendo switch|bose|iphone17|i phone 17|samsung tablet|tv|motorola|airpods pro 3|samsung galaxy s25 ultra|samsung watch|i phone 16|ipad pro|iphones|i pad|i phone 15|pokemon cards|galaxy s25|kindle|a36|iphone 16 plus|playstation|headphones|17 pro|dyson airwrap|ps5 controller|dyson|samsung a36|iphone 15 pro max 256gb|galaxy s26|s23|z fold 6|samsung a54 ultra|pokemon booster|smart watch|samsung a16|dji|iphone 11 pro|firestick|airpods 3|fold 6|samsung s23|a27|ipads|meta quest 3|meta quest 3s|earbuds|vivo|samsung a26|samsung a17 5g|jbl|gaming laptop|iphone 17 case|google pixel 10a|apple neo|16 pro max|a11|honor|10a|ipad 2025|samsung galaxy s24|a26|iphone6|s26 fe|apple watch series 12|samsung a11|iphone7e|laptops|mobile phones|samsung s26 plus|tablets|a16|samsung a27|galaxy a57|apple iphone|i phone 17 pro|lenovo|oppo|iphone pro|pixel 11|air pods|iphone 14 pro|camera|galaxy watch|airpod|apple pencil|s26 plus|17 pro max|pixel|galaxy tab|samsung s26 fe|switch|watch|s26 plus 256gb|samsung galaxy a17|garmin forerunner|phones|macbook air m5|galaxy buds|iphone pro max|ipro 6|imac|s25 edge|kodak|s25 fe|samsung s25 fe|mac mini m5|samsung flip 8|z fold 8 ultra|google pixel 11|google pixel 10|a57 5g|apple tv|samsung s25 plus|samsung z|i phone 17 pro max|asus|apple ipod|beats|ear buds|iphone 15 plus|pixel 10|samsung s26 edge|nothing phone|oneplus|xiaomi|redmi note 15|galaxy z flip 7|steam deck|rog ally|sony headphones|sony wh-1000xm6|airpods max|apple watch ultra 3|fitbit|ring doorbell|echo dot|chromebook|surface pro|ipad pro m5|macbook pro m5|hp laptop|dell laptop|monitor|gopro|instax|polaroid|nintendo switch oled|xbox controller|vr headset|power bank|charger|usb c cable`.split("|");

/** Gaps confirmed by hand: real products we can't offer, not search noise. */
const GAPS = new Set(["pokemon", "pokemon cards", "pokemon booster", "lego", "dyson airwrap"]);
const OUT = new Set(["airpods 3", "meta quest 3s", "steam deck", "iphone6", "ipro 6", "kodak"]);
/** Broad terms that match a lot of stock. */
const BROAD = new Set(["iphone", "samsung", "ipad", "apple", "laptop", "tablet", "phones", "samsung phones", "mobile phones", "iphones", "laptops", "tablets", "macbook", "samsung galaxy", "pixel"]);
/** Products launched this period, so they have no earlier searches. */
const NEW = /17|s26|a57|a37|a17|neo|duo|iphone air|switch 2|a16$|pixel 10a|10a|pixel 11|m5|fold 8|flip 8|ipad a16|ipad 11|2025|series 12|apple neo|a11/;

/** Small deterministic pseudo-random number in [0, 1). */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const HEAD = [3201, 2142, 2137, 2127, 1585, 1292, 982, 937, 742, 652, 646, 582, 523, 520, 513, 511, 507, 501, 484, 484, 481, 450, 449, 445, 441];

export const searchTerms: SearchTerm[] = TERMS.map((term, i) => {
  const tail = HEAD.length - 1;
  const s30 =
    i < HEAD.length ? HEAD[i] : Math.max(40, Math.round(441 * Math.pow(46 / 441, (i - tail) / (TERMS.length - tail)) * (0.97 + rand(i) * 0.04)));
  const isNew = NEW.test(term);
  const s90 = Math.round(s30 * (isNew ? 1.35 + rand(i + 3) * 0.4 : 2.5 + rand(i + 5) * 0.7));
  const prev30 = isNew ? 0 : Math.round(s30 * (0.62 + rand(i + 11) * 0.8));
  const prev90 = Math.round(s90 * (0.7 + rand(i + 17) * 0.6));
  const supply: Supply = GAPS.has(term)
    ? { kind: "gap" }
    : OUT.has(term)
      ? { kind: "out" }
      : { kind: "stock", units: BROAD.has(term) ? 100 + Math.round(rand(i + 23) * 900) : 1 + Math.round(rand(i + 29) * 45) };
  return { term, s30, s90, prev30, prev90, supply };
});

export const confirmedGaps = searchTerms.filter((t) => t.supply.kind === "gap");
