import poster from "../assets/images/pass.jpeg";

export const festivalPasses = [
  { id: "basic", name: "Basic", price: 100, description: "A joyful evening of dandiya.", features: ["Event entry", "Dandiya access", "Festival vibes"] },
  { id: "standard", name: "Standard", price: 200, description: "Extra comfort for the celebration.", features: ["Everything in Basic", "Priority entry", "Welcome refreshment"] },
  { id: "premium", name: "Premium", price: 300, description: "A fuller festive experience.", features: ["Everything in Standard", "Reserved zone", "Snack coupon"] },
  { id: "vip", name: "VIP", price: 400, description: "Our most memorable Navratri night.", features: ["Everything in Premium", "VIP seating", "Dedicated assistance"] },
];

export const navratriEvent = {
  slug: "shubh-savsar-navratri-2026",
  title: "Shubh Savsar Navratri 2026",
  category: "Navratri Event",
  date: "10 October – 19 October 2026",
  time: "7:00 PM onwards",
  venue: "Seasons Hotel, Rajkot, Gujarat",
  description: "Celebrate ten nights of Navratri in Rajkot with music, garba and dandiya. Gather your friends and family and choose a pass for your evening at Seasons Hotel.",
  poster,
  passes: festivalPasses,
};

export const publicEvents = [navratriEvent];
