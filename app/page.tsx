"use client";
import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ShieldCheck,
  Send,
  BarChart,
  Star,
  Building2,
  Users2,
  Globe2,
  ChevronDown,
  Menu,
  X,
  TrendingUp,
  Lock,
  Zap,
  Wifi,
  Play,
} from "lucide-react";
import Image from "next/image";
import Footer from "../components/footer/footer";
import NewsSection from "./dashboard/components/NewsSection";
import Link from "next/link";
import Navbar from "@/components/navbar/navbar";
import LiveTransactionPopup from "@/components/popup/popup";

/* ─── Data ─────────────────────────────────────────────────── */
const companyPlans = [
  "Secure Digital Banking",
  "Smart Investment Tools",
  "Easy International Transfers",
  "Crypto Integration",
];

const partners = [
  { name: "Visa", logo: "/asset/Visa.png" },
  { name: "Mastercard", logo: "/asset/Mastercard.png" },
  { name: "PayPal", logo: "/asset/PayPal.png" },
  { name: "Stripe", logo: "/asset/Stripe_Logo.png" },
  { name: "Revolut", logo: "/asset/Revolut.png" },
];

const testimonials = [
  {
    name: "Mary Talley Bowden ",
    role: "Entrepreneur",
    text: "Web3GlobalVault helped us scale globally with seamless payments and smart investment tools.",
    avatar: "/asset/user1.jpg",
    rating: 5,
  },
  {
    name: "Elon Musk",
    role: "CEO SPACEX ",
    text: "The dashboard is intuitive and the support team is always responsive. Highly recommended!",
    avatar: "/asset/elonmusk.jpg",
    rating: 5,
  },
  {
    name: "Xi Jinping",
    role: "President of China",
    text: "I love the security features and the cashback offers provided. GlobalVault is my go-to bank.",
    avatar: "/asset/jinping.jpg",
    rating: 5,
  },
];

const VIDEOS = [
  { id: "w8KA0hBt-L4", label: "Medbed" },
  { id: "8QA6T9R1WyQ", label: "Uphold App" },
  { id: "UU3c-1akOZw", label: "Kraken" },
  { id: "4OVgWbvYzIY", label: "SafePal" },
  { id: "mcUX-TiAaxU", label: "Crypto.com" },
  { id: "hoO8wBozHzI", label: "RobinHood" },
];

type Video = {
  id: string;
  label: string;
};

type HighlightCard = {
  icon: any;
  title: string;
  desc: string;
  delay: number;
};

type Step = {
  number: string;
  title: string;
  desc: string;
};

const platformHighlights: HighlightCard[] = [
  {
    icon: Wifi,
    title: "Instant Wallet Setup",
    desc: "Open your account in minutes with secure verification and smart onboarding.",
    delay: 0,
  },
  {
    icon: Send,
    title: "Global Transfers",
    desc: "Send funds across borders with low fees and fast FX settlement.",
    delay: 0.12,
  },
  {
    icon: Users2,
    title: "24/7 Support",
    desc: "Chat with experts anytime and get help across dashboards, cards, and payments.",
    delay: 0.24,
  },
  {
    icon: Building2,
    title: "Business Banking",
    desc: "Manage corporate accounts, payroll, and international treasury operations.",
    delay: 0.36,
  },
];

const workflowSteps: Step[] = [
  {
    number: "01",
    title: "Open your account",
    desc: "Sign up online, complete KYC fast, and start using your Web3GlobalVault wallet.",
  },
  {
    number: "02",
    title: "Fund with ease",
    desc: "Top up using cards, bank transfers, or crypto — all from one secure dashboard.",
  },
  {
    number: "03",
    title: "Grow with confidence",
    desc: "Invest, track, and protect your money with AI insights, lending, and global coverage.",
  },
];

/* ─── Video Player ──────────────────────────────────────────── */
function VideoPlayer({ videos }: { videos: Video[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = videos[activeIndex];

  return (
    <div className="space-y-4">
      {/* Tab pills */}
      <div className="flex flex-wrap justify-center gap-2">
        {videos.map((v, i) => (
          <button
            key={v.id}
            onClick={() => setActiveIndex(i)}
            className="px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200"
            style={{
              border: `1px solid ${activeIndex === i ? "var(--border-brand)" : "var(--border-default)"}`,
              background: activeIndex === i ? "var(--glass-brand-sm)" : "var(--glass-white-xs)",
              color: activeIndex === i ? "var(--brand-400)" : "var(--text-300)",
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Main player */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
          className="relative w-full pt-[56.25%] bg-black rounded-2xl overflow-hidden"
        >
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${active.id}?autoplay=1&mute=1&controls=1&modestbranding=1&rel=0`}
            title={active.label}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ border: "none" }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Thumbnail strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {videos.map((v, i) => (
          <button
            key={v.id}
            onClick={() => setActiveIndex(i)}
            className="group relative rounded-xl overflow-hidden transition-all duration-200"
            style={{
              border: `2px solid ${activeIndex === i ? "var(--border-brand)" : "var(--border-default)"}`,
              opacity: activeIndex === i ? 1 : 0.55,
            }}
          >
            <div className="relative w-full pt-[56.25%] bg-black">
              <img
                src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`}
                alt={v.label}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{
                    background: activeIndex === i ? "var(--brand-500)" : "rgba(255,255,255,0.15)",
                    backdropFilter: "blur(4px)",
                  }}
                >
                  <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                </div>
              </div>
            </div>
            <p
              className="text-center text-xs py-1 font-medium truncate px-1"
              style={{
                color: activeIndex === i ? "var(--brand-400)" : "var(--text-300)",
                background: "var(--glass-white-xs)",
              }}
            >
              {v.label}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Section Divider ───────────────────────────────────────── */
const SectionDivider = () => (
  <div className="max-w-7xl mx-auto px-6">
    <div
      style={{
        height: "1px",
        background:
          "linear-gradient(90deg, transparent 0%, var(--border-default) 20%, var(--border-brand) 50%, var(--border-default) 80%, transparent 100%)",
        margin: "0",
      }}
    />
  </div>
);

/* ─── Live indicator dot ────────────────────────────────────── */
const LiveDot = () => (
  <span className="status-dot status-dot-live" />
);

/* ─── Ambient Orbs ──────────────────────────────────────────── */
const Orbs = () => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
    {[
      { top: "8%", left: "2%", size: 560, delay: 0, color: "var(--brand-500)" },
      { top: "65%", left: "72%", size: 440, delay: 2.5, color: "var(--cyan-400)" },
      { top: "38%", left: "42%", size: 320, delay: 5, color: "var(--brand-700)" },
    ].map((o, i) => (
      <motion.div
        key={i}
        className="absolute rounded-full"
        style={{
          top: o.top,
          left: o.left,
          width: o.size,
          height: o.size,
          background: `radial-gradient(circle, ${
            i === 1 ? "rgba(34,211,238,0.07)" : "rgba(59,130,246,0.08)"
          } 0%, transparent 70%)`,
          filter: "blur(50px)",
        }}
        animate={{ scale: [1, 1.18, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 9 + i * 2, delay: o.delay, repeat: Infinity, ease: "easeInOut" }}
      />
    ))}
  </div>
);

/* ─── Stat Card ─────────────────────────────────────────────── */
function StatCard({ value, label }: { value: string | number; label: string }) {
  return (
    <div
      className="text-center px-8 py-6"
      style={{ borderLeft: "1px solid var(--border-subtle)" }}
    >
      <p
        className="text-4xl font-bold mb-1 text-gradient"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {value}
      </p>
      <p
        className="text-xs tracking-wider uppercase"
        style={{ color: "var(--text-300)", letterSpacing: "var(--tracking-wider)" }}
      >
        {label}
      </p>
    </div>
  );
}

/* ─── Feature Card ──────────────────────────────────────────── */
function FeatureCard({
  icon: Icon,
  title,
  desc,
  delay,
}: {
  icon: any;
  title: string;
  desc: string;
  delay: number;
}) {
  return (
    <motion.div
      className="card group relative p-8 overflow-hidden"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      viewport={{ once: true }}
      whileHover={{ y: -6 }}
    >
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, var(--glass-brand-md) 0%, transparent 65%)",
        }}
      />
      <div
        className="w-14 h-14 rounded-xl flex items-center justify-center mb-6"
        style={{
          background: "var(--glass-brand-sm)",
          border: "1px solid var(--border-brand)",
        }}
      >
        <Icon className="w-6 h-6" style={{ color: "var(--brand-400)" }} />
      </div>
      <h4
        className="text-xl font-bold mb-3"
        style={{ fontFamily: "var(--font-display)", color: "var(--text-0)" }}
      >
        {title}
      </h4>
      <p style={{ color: "var(--text-200)", fontSize: "var(--text-sm)", lineHeight: "var(--leading-normal)" }}>
        {desc}
      </p>
      <div
        className="mt-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0"
        style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
      >
        Learn more <ArrowRight className="w-3 h-3" />
      </div>
    </motion.div>
  );
}

function StepCard({ step }: { step: Step }) {
  return (
    <div className="card card-elevated rounded-[2rem] p-6 border border-white/10">
      <div
        className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-5 text-sm font-semibold"
        style={{
          background: "rgba(59, 130, 246, 0.12)",
          color: "var(--brand-400)",
        }}
      >
        {step.number}
      </div>
      <h4
        className="text-lg font-semibold mb-3"
        style={{ color: "var(--text-0)", fontFamily: "var(--font-display)" }}
      >
        {step.title}
      </h4>
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-200)" }}>
        {step.desc}
      </p>
    </div>
  );
}

/* ─── Testimonial Card ──────────────────────────────────────── */
function TestimonialCard({ t, delay }: { t: (typeof testimonials)[0]; delay: number }) {
  return (
    <motion.div
      className="card relative p-8"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      exit={{ opacity: 0, y: -20 }}
      viewport={{ once: true }}
      whileHover={{ scale: 1.02 }}
    >
      <span
        className="absolute top-4 right-6 text-6xl leading-none opacity-10 select-none"
        style={{ fontFamily: "Georgia, serif", color: "var(--brand-400)" }}
      >
        "
      </span>
      <div className="flex gap-1 mb-4">
        {Array.from({ length: t.rating }).map((_, i) => (
          <Star key={i} className="w-4 h-4 fill-current" style={{ color: "var(--brand-400)" }} />
        ))}
      </div>
      <p
        className="text-sm italic mb-6"
        style={{ color: "var(--text-100)", lineHeight: "var(--leading-normal)" }}
      >
        "{t.text}"
      </p>
      <div className="flex items-center gap-3">
        <Image
          src={t.avatar}
          alt={t.name}
          width={44}
          height={44}
          className="rounded-full object-cover avatar-md"
          style={{ border: "2px solid var(--border-brand)" }}
        />
        <div>
          <p className="font-semibold text-sm" style={{ color: "var(--text-0)" }}>
            {t.name}
          </p>
          <p className="text-xs" style={{ color: "var(--text-300)" }}>
            {t.role}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Globe Visual ──────────────────────────────────────────── */
const GlobeVisual = () => (
  <div className="relative flex justify-center items-center w-72 h-72">
    {[220, 175, 130].map((size, i) => (
      <motion.div
        key={i}
        className="absolute rounded-full"
        style={{
          width: size,
          height: size,
          border: `1px solid ${
            i === 0 ? "var(--border-brand)" : i === 1 ? "var(--border-cyan)" : "var(--border-default)"
          }`,
          opacity: 0.5 + i * 0.15,
        }}
        animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
        transition={{ duration: 18 + i * 7, repeat: Infinity, ease: "linear" }}
      />
    ))}
    <div
      className="relative w-24 h-24 rounded-full flex items-center justify-center"
      style={{
        background:
          "linear-gradient(135deg, var(--brand-600) 0%, var(--brand-400) 60%, var(--cyan-400) 100%)",
        boxShadow: "var(--shadow-glow-brand)",
      }}
    >
      <Globe2 className="w-10 h-10" style={{ color: "#fff" }} />
    </div>
    {[0, 60, 120, 180, 240, 300].map((deg, i) => (
      <motion.div
        key={i}
        className="absolute w-2 h-2 rounded-full"
        style={{
          background: i % 2 === 0 ? "var(--brand-400)" : "var(--cyan-400)",
          boxShadow: i % 2 === 0 ? "0 0 6px var(--brand-400)" : "0 0 6px var(--cyan-400)",
          top: "50%",
          left: "50%",
          marginTop: -4,
          marginLeft: -4,
          x: Math.cos((deg * Math.PI) / 180) * 105,
          y: Math.sin((deg * Math.PI) / 180) * 105,
        }}
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2 + i * 0.4, repeat: Infinity, ease: "easeInOut" }}
      />
    ))}
  </div>
);

/* ─── Main Component ─────────────────────────────────────────── */
export default function HomePage() {
  const [typingIndex, setTypingIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef(null);

  const { scrollY } = useScroll();
  const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);
  const heroY = useTransform(scrollY, [0, 500], [0, 80]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const phrase = companyPlans[typingIndex % companyPlans.length];
    let i = 0;
    setDisplayedText("");
    const iv = setInterval(() => {
      if (i < phrase.length) {
        setDisplayedText(phrase.slice(0, i + 1));
        i++;
      } else {
        clearInterval(iv);
        setTimeout(() => setTypingIndex((p) => p + 1), 2200);
      }
    }, 70);
    return () => clearInterval(iv);
  }, [typingIndex]);

  useEffect(() => {
    const ticket = setInterval(() => {
      setTestimonialIndex((prev) => (prev + 1) % testimonials.length);
    }, 7000);
    return () => clearInterval(ticket);
  }, []);

  const handlePrevTestimonial = () =>
    setTestimonialIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);

  const handleNextTestimonial = () =>
    setTestimonialIndex((prev) => (prev + 1) % testimonials.length);

  const activeTestimonial = testimonials[testimonialIndex];

  return (
    <div
      className="min-h-screen flex flex-col relative"
      style={{
        background: "var(--surface-0)",
        fontFamily: "var(--font-body)",
        color: "var(--text-0)",
      }}
    >
      <Navbar />
      <Orbs />

      {/* ══════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════ */}
      <motion.section
        ref={heroRef}
        className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-24 pb-16 z-10"
        style={{
          opacity: heroOpacity,
          y: heroY,
          backgroundImage: "url('https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExOXB5MDNlYmJrbmhjY3RkbGgwYTAwZmFtYjR6MGdkaW01OTV3amswMiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3ov9k1173PdfJWRsoE/giphy.gif')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
        }}
      >
        <div
          className="absolute inset-0 z-0"
          style={{
            background: "linear-gradient(135deg, rgba(6, 7, 10, 0.75) 0%, rgba(6, 7, 10, 0.65) 100%)",
          }}
        />
        <div className="relative z-10 flex flex-col items-center w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-8"
            style={{
              border: "1px solid var(--border-brand)",
              background: "var(--glass-brand-sm)",
              color: "var(--brand-300)",
              fontSize: "var(--text-xs)",
              letterSpacing: "var(--tracking-wider)",
              textTransform: "uppercase",
            }}
          >
            <LiveDot />
            Trusted by 2M+ customers worldwide
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="font-bold leading-none mb-6 max-w-5xl"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.8rem, 8vw, 5.5rem)",
              letterSpacing: "var(--tracking-tight)",
              color: "var(--text-0)",
            }}
          >
            Where Finance{" "}
            <span className="text-gradient">Meets</span>{" "}
            the Future
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-lg md:text-xl mb-4 max-w-xl leading-relaxed"
            style={{ color: "var(--text-200)" }}
          >
            Your gateway to smart, secure, and modern financial solutions crafted for today's world.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.45 }}
            className="mb-10 h-8 flex items-center justify-center"
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "var(--text-base)",
                color: "var(--brand-400)",
              }}
            >
              {displayedText}
              <span className="animate-pulse">▌</span>
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.55 }}
            className="flex flex-col sm:flex-row gap-4 items-center"
          >
            <a href="/signup" className="btn-primary btn-lg">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </a>
            <a href="#video-demo" className="btn-secondary btn-lg">
              Watch Demo
            </a>
          </motion.div>

          <motion.div
            className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
            style={{ color: "var(--text-400)" }}
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <span
              style={{
                fontSize: "var(--text-xs)",
                letterSpacing: "var(--tracking-wider)",
                textTransform: "uppercase",
              }}
            >
              Scroll
            </span>
            <ChevronDown className="w-4 h-4" />
          </motion.div>
        </div>
      </motion.section>

      {/* ══════════════════════════════════════════════════════
          STATS STRIP
      ══════════════════════════════════════════════════════ */}
      <motion.div
        className="relative z-10 max-w-5xl mx-auto w-full px-6 mb-4"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        <div
          className="card rounded-2xl grid grid-cols-2 md:grid-cols-4"
          style={{ borderRadius: "var(--radius-xl)" }}
        >
          {[
            { value: "40+", label: "Countries" },
            { value: "2M+", label: "Customers" },
            { value: "14+", label: "Years" },
            { value: "$50B+", label: "Processed" },
          ].map((s, i) => (
            <div key={s.label} style={i === 0 ? { borderLeft: "none" } : {}}>
              <StatCard {...s} />
            </div>
          ))}
        </div>
      </motion.div>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          HERO IMAGE + COPY
      ══════════════════════════════════════════════════════ */}
      <motion.section
        className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-16 items-center py-20 z-10"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
      >
        <div className="relative">
          <div
            className="absolute -inset-6 rounded-3xl pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 40% 40%, var(--glass-brand-md) 0%, transparent 65%)",
              filter: "blur(24px)",
            }}
          />
          <div
            className="relative rounded-2xl overflow-hidden"
            style={{ border: "1px solid var(--border-brand)" }}
          >
            <Image
              src="/asset/trumpmedbed.jpeg"
              alt="Mobile Payment System"
              width={600}
              height={450}
              className="w-full object-cover"
            />
            <div
              className="absolute bottom-4 left-4 right-4 rounded-xl p-4 flex items-center gap-3"
              style={{
                background: "rgba(6,7,10,0.85)",
                backdropFilter: "blur(16px)",
                border: "1px solid var(--border-brand)",
              }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "var(--glass-brand-md)" }}
              >
                <TrendingUp className="w-5 h-5" style={{ color: "var(--brand-400)" }} />
              </div>
              <div>
                <p style={{ fontSize: "var(--text-xs)", color: "var(--text-200)" }}>
                  Portfolio Growth
                </p>
                <p className="font-semibold" style={{ fontSize: "var(--text-sm)", color: "var(--text-0)" }}>
                  +24.6% this quarter
                </p>
              </div>
              <span className="badge badge-success ml-auto">Live</span>
            </div>
          </div>
        </div>

        <div>
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-4"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            About GlobalVault
          </p>
          <h2
            className="font-bold leading-tight mb-6"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              letterSpacing: "var(--tracking-tight)",
              color: "var(--text-0)",
            }}
          >
            Best Financial Company{" "}
            <span className="text-gradient">For Your Business</span>
          </h2>
          <p className="mb-8 leading-relaxed" style={{ color: "var(--text-200)" }}>
            At GlobalVault Financial, we help clients unlock their full financial potential with
            secure digital banking, automated investment tools, and trusted advisors —
            all at your fingertips.
          </p>
          <div className="flex gap-4 mb-8">
            {[
              { num: "76+", label: "Projects Completed" },
              { num: "14+", label: "Years of Experience" },
            ].map((s) => (
              <div
                key={s.label}
                className="card-brand px-6 py-4 rounded-xl text-center"
                style={{
                  background: "var(--glass-brand-sm)",
                  border: "1px solid var(--border-brand)",
                }}
              >
                <p
                  className="text-3xl font-bold text-gradient"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {s.num}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-200)" }}>
                  {s.label}
                </p>
              </div>
            ))}
          </div>
          <a href="/signin" className="btn-primary">
            Plan Your Financial Future <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          PARTNERS
      ══════════════════════════════════════════════════════ */}
      <motion.section
        id="partners"
        className="max-w-7xl mx-auto px-6 py-20 z-10"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        <div className="text-center mb-12">
          <p
            className="section-label mb-2"
            style={{
              fontSize: "var(--text-xs)",
              letterSpacing: "var(--tracking-wider)",
              textTransform: "uppercase",
              color: "var(--brand-400)",
              fontWeight: 600,
            }}
          >
            Ecosystem
          </p>
          <h3 className="section-header" style={{ fontFamily: "var(--font-display)" }}>
            Our Trusted Partners
          </h3>
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          {partners.map((partner, idx) => (
            <motion.div
              key={idx}
              className="flex flex-col items-center gap-2 px-8 py-5 rounded-xl cursor-pointer transition-base"
              style={{
                background: "var(--glass-white-xs)",
                border: "1px solid var(--border-default)",
                backdropFilter: "blur(12px)",
              }}
              whileHover={{ borderColor: "var(--border-brand)", y: -4, transition: { duration: 0.2 } }}
            >
              <Image
                src={partner.logo}
                alt={partner.name}
                width={72}
                height={36}
                className="object-contain opacity-70 hover:opacity-100 transition-opacity"
                style={{ filter: "brightness(0) invert(1)" }}
              />
              <span style={{ fontSize: "var(--text-xs)", color: "var(--text-300)" }}>
                {partner.name}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          FEATURES
      ══════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-6 py-20 z-10">
        <div className="text-center mb-16">
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-2"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            Why Us
          </p>
          <h3 className="section-header" style={{ fontFamily: "var(--font-display)" }}>
            Why Choose GlobalVault?
          </h3>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: "Bank-Grade Security",
              desc: "Your funds and personal data are protected using multi-layer encryption, biometric 2FA, and continuous AI-powered threat monitoring.",
              delay: 0,
            },
            {
              icon: Zap,
              title: "Fast Global Transfers",
              desc: "Seamlessly send money worldwide with competitive rates, real-time tracking, and instant settlement from our secure platform.",
              delay: 0.12,
            },
            {
              icon: BarChart,
              title: "Insightful Investments",
              desc: "Grow smarter with advanced dashboards, ML-driven risk analysis, and tailored insights into your financial performance.",
              delay: 0.24,
            },
          ].map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </div>
      </section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          PLATFORM HIGHLIGHTS
      ══════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-6 py-20 z-10">
        <div className="text-center mb-16">
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-2"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            Platform
          </p>
          <h3 className="section-header" style={{ fontFamily: "var(--font-display)" }}>
            Built for modern finance
          </h3>
          <p className="max-w-2xl mx-auto text-lg leading-relaxed" style={{ color: "var(--text-200)" }}>
            Discover the core capabilities that help businesses and individuals move faster, stay secure, and innovate with confidence.
          </p>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          {platformHighlights.map((item) => (
            <motion.div
              key={item.title}
              className="card group p-6 rounded-3xl border border-white/10 bg-black/10"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: item.delay }}
              viewport={{ once: true }}
              whileHover={{ y: -4 }}
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
                style={{ background: "rgba(59, 130, 246, 0.12)" }}
              >
                <item.icon className="w-6 h-6" style={{ color: "var(--brand-400)" }} />
              </div>
              <h4 className="text-lg font-semibold mb-3" style={{ color: "var(--text-0)", fontFamily: "var(--font-display)" }}>
                {item.title}
              </h4>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-200)" }}>
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-6 py-20 z-10">
        <div className="text-center mb-16">
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-2"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            Start in 3 steps
          </p>
          <h3 className="section-header" style={{ fontFamily: "var(--font-display)" }}>
            How Web3GlobalVault works
          </h3>
          <p className="max-w-2xl mx-auto text-lg leading-relaxed" style={{ color: "var(--text-200)" }}>
            From account creation to growth, these are the steps most customers follow to unlock their financial potential.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {workflowSteps.map((step) => (
            <StepCard key={step.number} step={step} />
          ))}
        </div>
      </section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          VIDEO SECTION
      ══════════════════════════════════════════════════════ */}
      <motion.section
        id="video-demo"
        className="max-w-7xl mx-auto px-6 py-20 z-10"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        <div className="text-center mb-12">
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-2"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            See It In Action
          </p>
          <h3
            className="section-header mb-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Experience GlobalVault MedBed Innovation
          </h3>
          <p
            className="max-w-2xl mx-auto text-lg leading-relaxed"
            style={{ color: "var(--text-200)" }}
          >
            Watch how our platform simplifies your financial journey with secure banking,
            smart investments, and healthcare benefits.
          </p>
        </div>

        <motion.div
          className="relative rounded-2xl overflow-hidden group"
          style={{
            border: "1px solid var(--border-brand)",
            background: "var(--surface-0)",
          }}
          whileHover={{ boxShadow: "0 0 30px rgba(59, 130, 246, 0.2)" }}
          transition={{ duration: 0.3 }}
        >
          {/* Glow */}
          <div
            className="absolute -inset-8 rounded-3xl pointer-events-none -z-10"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, var(--glass-brand-md) 0%, transparent 60%)",
              filter: "blur(24px)",
            }}
          />

          {/* Video player with tabs + thumbnails */}
          <div className="p-4 sm:p-6">
            <VideoPlayer videos={VIDEOS} />
          </div>

          {/* Bottom gradient overlay */}
          <div
            className="absolute inset-0 pointer-events-none rounded-2xl"
            style={{
              background: "linear-gradient(to top, rgba(6,7,10,0.05) 0%, transparent 50%)",
            }}
          />
        </motion.div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-center mt-12">
          <a href="/signup" className="btn-primary btn-lg">
            Get Started <ArrowRight className="w-4 h-4" />
          </a>
          <a href="#" className="btn-secondary btn-lg">
            Learn More
          </a>
        </div>
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          IMAGE CARDS
      ══════════════════════════════════════════════════════ */}
      <motion.section
        className="max-w-7xl mx-auto px-6 py-20 z-10 grid md:grid-cols-2 gap-6"
        initial={{ opacity: 0, scale: 0.97 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        {[
          {
            img: "/asset/card1.png",
            tag: "Advisory",
            title: "Expert Financial Advice",
            desc: "Talk to certified consultants about business growth and smart investments.",
            icon: Lock,
          },
          {
            img: "/asset/card2.png",
            tag: "Analytics",
            title: "Real-Time Investment Tracking",
            desc: "Track and grow your investments with real-time insights and powerful dashboards.",
            icon: TrendingUp,
          },
        ].map(({ img, tag, title, desc, icon: Icon }) => (
          <motion.div
            key={title}
            className="card group rounded-2xl overflow-hidden cursor-pointer"
            whileHover={{ y: -4 }}
          >
            <div className="relative h-64 overflow-hidden">
              <Image
                src={img}
                alt={title}
                width={700}
                height={400}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, var(--surface-0) 0%, rgba(6,7,10,0.15) 60%, transparent 100%)",
                }}
              />
              <span className="badge badge-brand absolute top-4 left-4">{tag}</span>
            </div>
            <div className="p-6" style={{ background: "var(--glass-white-xs)" }}>
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: "var(--glass-brand-sm)" }}
                >
                  <Icon className="w-4 h-4" style={{ color: "var(--brand-400)" }} />
                </div>
                <div>
                  <h4
                    className="font-semibold mb-1"
                    style={{ color: "var(--text-0)", fontFamily: "var(--font-display)" }}
                  >
                    {title}
                  </h4>
                  <p style={{ fontSize: "var(--text-sm)", color: "var(--text-200)" }}>{desc}</p>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          TESTIMONIALS
      ══════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-6 py-20 z-10">
        <div className="text-center mb-12">
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-2"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            Social Proof
          </p>
          <h3 className="section-header" style={{ fontFamily: "var(--font-display)" }}>
            What Our Clients Say
          </h3>
        </div>

        <div className="flex flex-col items-center gap-4 mb-10 sm:flex-row sm:justify-center">
          <button
            onClick={handlePrevTestimonial}
            className="btn-secondary rounded-full px-5 py-3 text-sm"
          >
            Previous
          </button>
          <div
            className="rounded-full px-4 py-2 text-sm font-semibold"
            style={{ background: "rgba(255,255,255,0.08)", color: "var(--text-0)" }}
          >
            {testimonialIndex + 1} / {testimonials.length}
          </div>
          <button
            onClick={handleNextTestimonial}
            className="btn-secondary rounded-full px-5 py-3 text-sm"
          >
            Next
          </button>
        </div>

        <div className="relative max-w-3xl mx-auto">
          <AnimatePresence mode="wait">
            <TestimonialCard
              key={activeTestimonial.name}
              t={activeTestimonial}
              delay={0}
            />
          </AnimatePresence>
        </div>
      </section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          GLOBAL REACH
      ══════════════════════════════════════════════════════ */}
      <motion.section
        className="max-w-7xl mx-auto px-6 py-20 z-10 grid md:grid-cols-2 gap-16 items-center"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        <div>
          <p
            className="text-xs font-semibold tracking-wider uppercase mb-2"
            style={{ color: "var(--brand-400)", letterSpacing: "var(--tracking-wider)" }}
          >
            Presence
          </p>
          <h4
            className="font-bold leading-tight mb-6"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 4vw, 2.8rem)",
              letterSpacing: "var(--tracking-tight)",
              color: "var(--text-0)",
            }}
          >
            A Truly Global Bank
          </h4>
          <p className="mb-6 leading-relaxed" style={{ color: "var(--text-200)" }}>
            Web3GlobalVault operates in over 40 countries, serving millions of customers with
            local expertise and global standards. No matter where you are, we're there.
          </p>
          <ul className="space-y-3">
            {[
              "Offices in North America, Europe & Asia",
              "24/7 multilingual support in 12 languages",
              "International compliance & regulatory standards",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 text-sm"
                style={{ color: "var(--text-100)" }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: "var(--brand-400)" }}
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex justify-center">
          <Image
            src="/asset/bodyy.jpeg"
            alt="VR Experience"
            width={500}
            height={500}
            className="w-full max-w-md h-auto object-contain"
          />
        </div>
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          LOANS & OFFERS
      ══════════════════════════════════════════════════════ */}
      <motion.section
        className="max-w-7xl mx-auto px-6 py-20 z-10 grid md:grid-cols-2 gap-6"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        <div
          className="card-brand p-8 rounded-2xl relative overflow-hidden group"
          style={{
            background:
              "linear-gradient(135deg, var(--glass-brand-md) 0%, var(--glass-brand-xs) 100%)",
            border: "1px solid var(--border-brand)",
          }}
        >
          <div
            className="absolute -top-12 -right-12 w-40 h-40 rounded-full pointer-events-none"
            style={{
              background: "radial-gradient(circle, var(--brand-glow-sm), transparent)",
            }}
          />
          <h4
            className="text-2xl font-bold mb-3"
            style={{ fontFamily: "var(--font-display)", color: "var(--text-0)" }}
          >
            Need a Loan?
          </h4>
          <p className="text-sm mb-5 leading-relaxed" style={{ color: "var(--text-200)" }}>
            GlobalVault offers quick personal and business loans with flexible repayment options,
            low interest rates, and instant digital approval.
          </p>
          <a
            href="#"
            className="inline-flex items-center gap-2 text-sm font-semibold transition-base"
            style={{ color: "var(--brand-400)" }}
          >
            Check your eligibility <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="card p-8 rounded-2xl relative overflow-hidden">
          <div className="flex items-center gap-2 mb-5">
            <Star className="w-5 h-5 fill-current" style={{ color: "var(--brand-400)" }} />
            <h4
              className="text-2xl font-bold"
              style={{ fontFamily: "var(--font-display)", color: "var(--text-0)" }}
            >
              Best Offers for You
            </h4>
          </div>
          <ul className="space-y-3">
            {[
              "4% cashback on all card purchases",
              "Free international transfer this month",
              "Refer & earn $250 instantly",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 text-sm"
                style={{ color: "var(--text-100)" }}
              >
                <span
                  className="status-dot"
                  style={{
                    background: "var(--success-400)",
                    boxShadow: "0 0 6px var(--success-400)",
                  }}
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          CTA BANNER
      ══════════════════════════════════════════════════════ */}
      <motion.section
        className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        viewport={{ once: true }}
      >
        <div className="max-w-7xl mx-auto">
          <div
            className="relative overflow-hidden text-center rounded-2xl sm:rounded-3xl px-5 py-12 sm:px-8 sm:py-16 lg:px-16 lg:py-20"
            style={{
              background:
                "linear-gradient(135deg, var(--glass-brand-md) 0%, var(--glass-white-xs) 50%, var(--glass-brand-sm) 100%)",
              border: "1px solid var(--border-brand)",
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 0%, var(--brand-glow-sm) 0%, transparent 65%)",
              }}
            />
            <div className="relative z-10 flex flex-col items-center">
              <p
                className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.25em] mb-4"
                style={{ color: "var(--brand-400)" }}
              >
                Get Started Today
              </p>
              <h3
                className="font-bold leading-tight max-w-3xl mx-auto mb-5 text-3xl sm:text-4xl md:text-5xl"
                style={{ fontFamily: "var(--font-display)", color: "var(--text-0)" }}
              >
                Ready to Take Control of Your Finances?
              </h3>
              <p
                className="max-w-xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed mb-8 sm:mb-10 px-1"
                style={{ color: "var(--text-200)" }}
              >
                Join over 2 million customers who trust Web3GlobalVault for seamless, secure, and smart banking.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
                <a
                  href="/signup"
                  className="btn-primary btn-lg inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[52px] px-6 sm:px-8 text-sm sm:text-base"
                >
                  Open Your Free Account
                  <ArrowRight className="w-4 h-4 flex-shrink-0" />
                </a>
                <Link
                  href="/medbed-appointment"
                  className="btn-secondary btn-lg inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[52px] px-6 sm:px-8 text-sm sm:text-base"
                >
                  Medbed Appointment
                  <ArrowRight className="w-4 h-4 flex-shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          NEWS
      ══════════════════════════════════════════════════════ */}
      <div className="z-10">
        <NewsSection />
      </div>

      <SectionDivider />

      {/* ══════════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════════ */}
      <div className="z-10">
        <Footer />
      </div>

      <LiveTransactionPopup />
    </div>
  );
}