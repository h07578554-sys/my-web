export const siteUrl = (() => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "";
})();

const whatsappText = encodeURIComponent(
  "Hello AI AGENTS, I would like to talk about an AI voice receptionist for my business.",
);

export const site = {
  name: "AI AGENTS",
  slogan: "INTELLIGENT CONVERSATIONS. SMARTER BUSINESSES.",
  title: "AI AGENTS | Intelligent AI Voice Receptionists for Businesses",
  description:
    "Discover AI AGENTS — customized AI voice receptionists that help businesses answer calls, assist customers, and improve communication across multiple industries.",
  email: "agenticai1635@gmail.com",
  tiktok: "https://www.tiktok.com/@aiagentxofficial",
  instagram: "https://www.instagram.com/aiagent.8205021?lqvp=MWR2ZXk4bnFnc3ltOQ==",
  whatsapp: [
    {
      display: "+92 314 1500623",
      href: `https://wa.me/923141500623?text=${whatsappText}`,
    },
    {
      display: "+92 323 9534735",
      href: `https://wa.me/923239534735?text=${whatsappText}`,
    },
    {
      display: "+92 318 9900296",
      href: `https://wa.me/923189900296?text=${whatsappText}`,
    },
  ],
};

export const navLinks = [
  { href: "#home", id: "home", label: "Home" },
  { href: "#about", id: "about", label: "About" },
  { href: "#solutions", id: "solutions", label: "Solutions" },
  { href: "#industries", id: "industries", label: "Industries" },
  { href: "#how-it-works", id: "how-it-works", label: "How It Works" },
  { href: "#benefits", id: "benefits", label: "Benefits" },
  { href: "#faq", id: "faq", label: "FAQ" },
  { href: "#contact", id: "contact", label: "Contact" },
];

export function frameIndex(progress: number, total: number) {
  if (total <= 1) return 0;
  const clamped = Math.min(1, Math.max(0, progress));
  return Math.min(total - 1, Math.max(0, Math.round(clamped * (total - 1))));
}
