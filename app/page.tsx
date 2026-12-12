"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Menu, PhoneCall, X } from "lucide-react";
import { site, navLinks } from "@/lib/site";
import { Reveal } from "@/components/Reveal";
import { SectionHeading } from "@/components/SectionHeading";
import { ScrollSequence } from "@/components/ScrollSequence";

const industries = ["Restaurants & cafés", "Salons & beauty", "Clinics & dental", "Hotels & hospitality", "Gyms & fitness", "Real estate", "Car dealerships", "Travel & education", "Professional services"];
const faqs = [
  ["What is an AI voice receptionist?", "It is a configured voice assistant that can answer calls, speak with callers, share business information, and help with common requests."],
  ["Can it make appointments or reservations?", "It can assist with appointment and reservation inquiries when the required business process and supported systems are configured."],
  ["Will it work for my industry?", "AI AGENTS can discuss use cases for customer-facing businesses including restaurants, salons, clinics, hospitality, fitness, real estate, and professional services."],
  ["Can it answer after business hours?", "Depending on the configuration, an AI receptionist can provide customer assistance outside your normal business hours."],
  ["How do we get started?", "Tell us about your business and the calls you receive. We will discuss a suitable setup and the next steps with you."],
];

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [formError, setFormError] = useState("");
  const pageProgressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let progressFrame = 0;
    const updateProgress = () => {
      if (progressFrame) return;
      progressFrame = window.requestAnimationFrame(() => {
        progressFrame = 0;
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        if (pageProgressRef.current) pageProgressRef.current.style.transform = `scaleX(${progress})`;
      });
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
    return () => {
      if (progressFrame) window.cancelAnimationFrame(progressFrame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const business = String(data.get("business") || "").trim();
    const message = String(data.get("message") || "").trim();
    if (!name || !email || !business || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Please complete the required fields with a valid email address.");
      return;
    }
    const subject = encodeURIComponent(`AI AGENTS inquiry — ${business}`);
    const body = encodeURIComponent(`Name: ${name}\nBusiness: ${business}\nEmail: ${email}\nPhone: ${data.get("phone") || "Not provided"}\nIndustry: ${data.get("industry") || "Not selected"}\n\n${message}`);
    window.location.href = `mailto:${site.email}?subject=${subject}&body=${body}`;
    setFormError("Your email app should open with this inquiry ready to send. If it does not, contact us by email or WhatsApp.");
  }

  return <>
    <div className="page-progress" aria-hidden="true"><span ref={pageProgressRef} /></div>
    <header className="site-header">
      <a href="#home" className="brand-lockup" aria-label="AI AGENTS home"><Image src={`${basePath}/brand/logo-horizontal.jpg`} alt="" width={188} height={58} priority className="brand-wide" /><Image src={`${basePath}/brand/logo-mark.jpg`} alt="" width={48} height={48} priority className="brand-compact" /></a>
      <nav className="desktop-nav" aria-label="Main navigation">{navLinks.slice(1, 7).map((link) => <a key={link.id} href={link.href}>{link.label}</a>)}</nav>
      <a className="header-cta" href="#contact">Let’s talk <ArrowUpRight size={15} /></a>
      <button className="mobile-toggle" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      {menuOpen && <nav className="mobile-menu" aria-label="Mobile navigation">{navLinks.map((link) => <a key={link.id} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}<ArrowUpRight size={16} /></a>)}</nav>}
    </header>

    <main id="main">
      <ScrollSequence id="home" scene="scene-1" eyebrow="AI VOICE RECEPTIONISTS FOR BUSINESS" title={<>Every call,<br /><span className="text-violet-gradient">a better connection.</span></>} description="Meet a more helpful way to answer your business phone. AI AGENTS creates customized voice receptionists that welcome callers and take care of everyday questions." hero />

      <section id="about" className="intro-section section-pad scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-10 lg:grid-cols-[.78fr_1.22fr] lg:gap-24">
          <Reveal><span className="eyebrow"><i /> A NEW KIND OF FRONT DESK</span><h2 className="mt-6 font-display text-4xl font-medium leading-tight tracking-[-.045em] sm:text-5xl">A calm, capable voice for your busiest moments.</h2></Reveal>
          <Reveal className="intro-description"><p>When the phone rings, your team shouldn’t have to choose between helping the person in front of them and the caller waiting on the line.</p><p>Our customized AI voice receptionists handle everyday conversations, share the details people need, and help your business stay responsive.</p><a href="#how-it-works" className="text-link">See how it works <ArrowRight size={15} /></a></Reveal>
        </div>
      </section>

      <section id="solutions" className="section-pad solutions-section scroll-mt-20">
        <div className="mx-auto max-w-7xl px-5 md:px-10"><Reveal><SectionHeading eyebrow="BUILT FOR THE EVERYDAY" title="Small conversations. A real difference to your day." text="Give routine calls a reliable first response, so your people can focus on the work that needs them most." /></Reveal>
          <div className="solution-grid mt-14">
            {[{n:"01",t:"Answer calls",d:"Welcome callers with a natural voice and help make sure every inquiry gets a response."},{n:"02",t:"Share the details",d:"Offer business information and answers to the frequently asked questions your team hears every day."},{n:"03",t:"Support next steps",d:"Assist with appointment, reservation, and customer inquiries based on your configured workflow."},{n:"04",t:"Stay available",d:"Extend customer assistance beyond normal hours when your business setup calls for it."}].map((item) => <Reveal key={item.n} className="solution-card"><span className="solution-index">{item.n}</span><div><h3>{item.t}</h3><p>{item.d}</p></div><ArrowUpRight className="solution-arrow" size={18} /></Reveal>)}
          </div>
        </div>
      </section>

      <section id="restaurant" className="restaurant-intro section-pad scroll-mt-20">
        <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 md:px-10 lg:grid-cols-[1fr_.7fr]">
          <Reveal><span className="eyebrow"><i /> A MOMENT IN THE RESTAURANT</span><h2 className="mt-6 max-w-3xl font-display text-4xl font-medium leading-tight tracking-[-.05em] sm:text-6xl">The dinner rush is busy enough.</h2></Reveal>
          <Reveal><p className="max-w-md text-base leading-8 text-white/55">Let your AI receptionist pick up the phone, answer common questions, and help with order or reservation inquiries while your team serves the room.</p></Reveal>
        </div>
      </section>
      <ScrollSequence id="restaurant-sequence" scene="scene-2" eyebrow="02 / RESTAURANTS & CAFÉS" title="Keep the welcome going, even when the kitchen is moving." description="From opening hours and menu questions to reservation and order inquiries, a configured restaurant receptionist can help callers find their next step." />

      <section id="industries" className="industries-section section-pad scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-10 lg:grid-cols-[.82fr_1.18fr] lg:gap-20">
          <Reveal><SectionHeading eyebrow="ONE SERVICE, MANY SETTINGS" title="Made to fit the way your business serves people." text="Every industry has its own rhythm. Start with the conversations your customers actually have." /></Reveal>
          <div className="industry-list">{industries.map((industry, i) => <Reveal key={industry} className="industry-item"><span>0{i+1}</span><h3>{industry}</h3><ArrowUpRight size={16} /></Reveal>)}</div>
        </div>
      </section>

      <ScrollSequence id="business-network" scene="scene-3" eyebrow="03 / ACROSS YOUR BUSINESS" title="One more way to keep your business in the conversation." description="Explore how a voice receptionist can support different customer-facing teams, with the right information and workflows for each business." />

      <section id="how-it-works" className="process-section section-pad scroll-mt-20">
        <div className="mx-auto max-w-7xl px-5 md:px-10"><Reveal><SectionHeading eyebrow="A SIMPLE PLACE TO START" title="From your calls to a more helpful first response." text="A practical, collaborative setup begins with how your business already works." /></Reveal>
          <div className="process-grid mt-16">{[{n:"01",t:"Tell us about your business",d:"Share the kinds of calls you receive and what customers usually need."},{n:"02",t:"Shape the experience",d:"We’ll discuss a voice receptionist configured around your information and priorities."},{n:"03",t:"Put it to work",d:"Plan a suitable launch and supported connections for your business workflow."}].map((step) => <Reveal key={step.n} className="process-step"><span>{step.n}</span><h3>{step.t}</h3><p>{step.d}</p></Reveal>)}</div>
        </div>
      </section>

      <section id="benefits" className="benefits-section section-pad scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-24">
          <Reveal><span className="eyebrow"><i /> MORE ROOM FOR YOUR TEAM</span><h2 className="mt-6 font-display text-4xl font-medium leading-tight tracking-[-.05em] sm:text-5xl">A better call experience can start with a better first answer.</h2><p className="mt-6 max-w-lg leading-8 text-white/55">Support the people who make your business special with a little more time, focus, and consistency.</p></Reveal>
          <div className="benefit-list">{["Help reduce missed calls", "Give customers a clear first response", "Answer recurring questions consistently", "Support inquiries outside regular hours, when configured", "Keep your team focused on in-person service"].map((benefit) => <Reveal key={benefit} className="benefit-row"><span><Check size={16} /></span><p>{benefit}</p></Reveal>)}</div>
        </div>
      </section>

      <section className="comparison-section section-pad"><div className="mx-auto max-w-7xl px-5 md:px-10"><Reveal><SectionHeading eyebrow="A MORE FLEXIBLE FRONT DESK" title="Your team stays at the heart of the experience." text="AI AGENTS supports everyday communication. Your people stay in charge of the care, decisions, and personal service that make your business yours." /></Reveal>
        <div className="comparison-grid mt-12"><div><span>YOUR TEAM</span><h3>Human care, where it matters most.</h3><p>Personal attention, thoughtful decisions, and the details that benefit from a real conversation.</p></div><div className="comparison-plus">+</div><div><span>AI RECEPTIONIST</span><h3>A reliable first response, around routine calls.</h3><p>Common questions and everyday inquiries handled according to your business configuration.</p></div></div>
      </div></section>

      <section id="faq" className="faq-section section-pad scroll-mt-20"><div className="mx-auto grid max-w-7xl gap-10 px-5 md:px-10 lg:grid-cols-[.75fr_1.25fr] lg:gap-24"><Reveal><SectionHeading eyebrow="GOOD TO KNOW" title="A few things business owners ask." text="Have a question about your setup? We’re happy to talk it through." /></Reveal><div className="faq-list">{faqs.map(([question, answer], i) => <div className="faq-item" key={question}><button aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}><span>{question}</span><ChevronDown size={18} className={openFaq === i ? "rotate-180" : ""} /></button><div className={`accordion-panel ${openFaq === i ? "open" : ""}`}><div><p>{answer}</p></div></div></div>)}</div></div></section>

      <section id="contact" className="contact-section section-pad scroll-mt-20"><div className="contact-halo" aria-hidden="true" /><div className="relative mx-auto grid max-w-7xl gap-14 px-5 md:px-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-24">
        <div><Reveal><span className="eyebrow"><i /> START A CONVERSATION</span><h2 className="mt-6 font-display text-5xl font-medium leading-[1.05] tracking-[-.055em] sm:text-6xl">Let’s find the right voice for your business.</h2><p className="mt-6 max-w-md leading-8 text-white/55">Tell us a little about your business and the conversations you want to improve.</p>
          <div className="mt-10 contact-methods"><a href={`mailto:${site.email}`}><span className="contact-icon"><ArrowUpRight size={17} /></span><span><small>EMAIL</small>{site.email}</span></a>{site.whatsapp.map((number) => <a key={number.display} href={number.href} target="_blank" rel="noreferrer"><span className="contact-icon"><PhoneCall size={17} /></span><span><small>WHATSAPP</small>{number.display}</span></a>)}</div>
        </Reveal></div>
        <Reveal><form className="contact-form" onSubmit={submitInquiry} noValidate>
          <div className="form-row"><label>Full name *<input name="name" autoComplete="name" required placeholder="Your name" /></label><label>Business name *<input name="business" autoComplete="organization" required placeholder="Company or business" /></label></div>
          <div className="form-row"><label>Email address *<input name="email" type="email" autoComplete="email" required placeholder="you@business.com" /></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="+92 …" /></label></div>
          <label>Business industry<select name="industry" defaultValue=""><option value="" disabled>Select an industry</option>{industries.map((name) => <option key={name}>{name}</option>)}<option>Other</option></select></label>
          <label>How can we help? *<textarea name="message" required rows={4} placeholder="Tell us about the calls your business receives…" /></label>
          <div className="form-submit"><button className="button-primary" type="submit">Prepare my inquiry <ArrowRight size={16} /></button><span>Opens your email app to send</span></div>
          {formError && <p className="form-message" role="status">{formError}</p>}
        </form></Reveal>
      </div></section>
    </main>

    <footer className="site-footer"><div className="mx-auto max-w-7xl px-5 md:px-10"><div className="footer-main"><div><a href="#home" className="footer-logo"><Image src={`${basePath}/brand/logo-horizontal.jpg`} alt="AI AGENTS" width={188} height={58} /></a><p>{site.slogan}</p></div><div className="footer-links"><div><span>EXPLORE</span><a href="#solutions">Solutions</a><a href="#industries">Industries</a><a href="#how-it-works">How it works</a></div><div><span>CONNECT</span><a href={`mailto:${site.email}`}>Email us</a><a href={site.tiktok} target="_blank" rel="noreferrer">TikTok <ArrowUpRight size={13} /></a><a href={site.instagram} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={13} /></a></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} AI AGENTS. All rights reserved.</span><span>Intelligent conversations. Smarter businesses.</span></div></div></footer>
  </>;
}
