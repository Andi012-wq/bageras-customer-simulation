// 100 synthetic customer personas. No real people. Deterministic (seeded) so runs are repeatable.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FIRST = ['Ava','Liam','Mia','Noah','Zoe','Ethan','Lena','Omar','Priya','Mateo','Sofia','Kenji','Amara','Lucas','Hana','Daniel','Isla','Yusuf','Chloe','Ravi','Elena','Theo','Nadia','Marcus','Ingrid','Jonas','Leila','Tomas','Grace','Diego','Sana','Felix','Maya','Adrian','Lucia','Samir','Ruby','Oliver','Keiko','Victor','Freya','Hugo','Aisha','Pablo','Emma','Idris','Vera','Carlos','Nina','Rafael','Olga','Kofi','Julia','Arjun','Sienna','Mark','Yara','Anton','Teresa','Bruno','Fatima','Erik','Nora','Dev','Clara','Ben','Rosa','Haruto','Leah','Sam','Mina','Gabriel','Tara','Louis','Ada','Khalid','Paula','Ivan','Ayla','Ryan','Beatriz','Jin','Sarah','Malik','Helena','Kris','Dana','Musa','Ella','Pierre','Gina','Tariq','Lara','Ned','Abena','Simon','Irene','Walt','Yuki','Hamza','Eva','Colin','Mara'];
const LAST = ['Carter','Novak','Okafor','Rossi','Tanaka','Haddad','Schmidt','Silva','Kowalski','Nguyen','Brooks','Ahmed','Lindqvist','Moreau','Patel','Garcia','Ibrahim','Costa','Weber','Kim','Dubois','Reyes','Jensen','Mensah','Ortiz','Fischer','Sato','Khan','Romero','Berg'];
const CITIES = ['Chicago, US','Toronto, CA','London, UK','Berlin, DE','Lagos, NG','Sydney, AU','Mumbai, IN','Madrid, ES','Seoul, KR','Austin, US','Paris, FR','Dubai, AE','Warsaw, PL','Mexico City, MX','Stockholm, SE'];

const ARCHETYPES = [
  { id: 'luxury-buyer', label: 'Established luxury buyer', ageRange: [38, 62], budget: [900, 2500], trust: [6, 9], priceSens: [1, 4], design: 'minimal, premium photography', habit: 'buys a few statement pieces a year, expects brand story and craftsmanship detail' },
  { id: 'aspirational', label: 'Aspirational shopper', ageRange: [22, 32], budget: [120, 350], trust: [3, 6], priceSens: [5, 8], design: 'bold, social-media style', habit: 'saves for a piece, compares prices, reads reviews heavily' },
  { id: 'bargain-hunter', label: 'Bargain hunter', ageRange: [24, 45], budget: [60, 180], trust: [2, 5], priceSens: [8, 10], design: 'any, wants visible discounts', habit: 'checks for sales codes and free shipping before anything else' },
  { id: 'gift-buyer', label: 'Gift buyer', ageRange: [30, 60], budget: [100, 400], trust: [4, 7], priceSens: [4, 7], design: 'clean and simple', habit: 'short visit, needs gift options and delivery dates' },
  { id: 'eco-conscious', label: 'Eco-conscious buyer', ageRange: [25, 40], budget: [150, 400], trust: [5, 8], priceSens: [3, 6], design: 'natural colors, calm layout', habit: 'looks for materials, sourcing and vegan or recycled claims' },
  { id: 'tech-savvy', label: 'Mobile-first digital shopper', ageRange: [18, 29], budget: [80, 250], trust: [3, 6], priceSens: [5, 7], design: 'fast, app-like, dark mode', habit: 'shops only on phone, leaves quickly on slow or awkward pages' },
  { id: 'professional', label: 'Busy professional', ageRange: [30, 50], budget: [250, 900], trust: [5, 8], priceSens: [2, 5], design: 'clean, efficient', habit: 'wants fast answers on shipping and returns, buys in one session' },
  { id: 'skeptic', label: 'Cautious skeptic', ageRange: [35, 65], budget: [200, 700], trust: [1, 4], priceSens: [4, 7], design: 'conservative', habit: 'looks for contact details, company info and return policy before buying' },
  { id: 'trend-follower', label: 'Trend follower', ageRange: [19, 28], budget: [100, 300], trust: [3, 6], priceSens: [4, 7], design: 'current, editorial', habit: 'buys what looks popular, checks new arrivals' },
  { id: 'collector', label: 'Brand collector', ageRange: [28, 55], budget: [300, 1500], trust: [4, 8], priceSens: [1, 4], design: 'brand-focused', habit: 'looks for specific brand names and model details' },
];

export function makePersonas() {
  const r = rng(20261211);
  const out = [];
  for (let i = 0; i < 100; i++) {
    const a = ARCHETYPES[i % ARCHETYPES.length];
    const between = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const age = between(a.ageRange[0], a.ageRange[1]);
    const budget = between(a.budget[0], a.budget[1]);
    out.push({
      id: i + 1,
      name: `${pick(FIRST)} ${pick(LAST)}`,
      archetype: a.label,
      age,
      city: pick(CITIES),
      monthlyBudgetUSD: budget,
      trustInOnlineStores: between(a.trust[0], a.trust[1]), // 1-10
      priceSensitivity: between(a.priceSens[0], a.priceSens[1]), // 1-10, 10 = very sensitive
      interestLevel: between(3, 9), // interest in handbags, 1-10
      designPreference: a.design,
      shoppingHabit: a.habit,
      patience: between(2, 9), // how long they stay before leaving
      deviceMobileShare: r() < 0.55 ? 'mobile' : 'desktop',
    });
  }
  return out;
}
