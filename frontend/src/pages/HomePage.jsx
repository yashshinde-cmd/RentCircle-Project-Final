import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  PlusCircle,
  BadgeCheck,
  Monitor,
  Laptop,
  Smartphone,
  Camera,
  BookOpen,
  Cpu,
  Calculator,
  Gamepad2,
  Armchair,
  Bike,
  Box,
} from "lucide-react";
import { api, formatMoney, timeAgo } from "../lib/api";
import { ProductCard } from "../components/ProductCard";

const ICON_MAP = {
  Monitor,
  Laptop,
  Smartphone,
  Camera,
  BookOpen,
  Cpu,
  Calculator,
  Gamepad2,
  Armchair,
  Bike,
  Box,
};

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/products/categories"),
      api.get("/products?featured=true&per_page=4"),
      api.get("/products?sort=newest&per_page=4"),
      api.get("/products?campus=KBT&per_page=3"),
    ])
      .then(([cRes, fRes, rRes, nRes]) => {
        setCategories(cRes.data.categories || []);
        setFeatured(fRes.data.products || []);
        setRecent(rRes.data.products || []);
        setNearby(nRes.data.products || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-surface">
      {/* HERO SECTION */}
      <section className="max-w-market mx-auto px-4 sm:px-6 pt-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-soft/80 text-teal-dark text-xs font-semibold mb-4 border border-teal-accent/20">
              <BadgeCheck className="w-3.5 h-3.5 text-teal" />
              Verified Campus Student Marketplace
            </div>
            <h1 className="font-display text-4xl sm:text-5xl text-navy leading-[1.08] tracking-tight">
              Everything You Need, Just a Rent Away.
            </h1>
            <p className="mt-4 text-ink-muted text-base sm:text-lg leading-relaxed max-w-lg">
              Discover affordable rentals from students around your campus. Rent
              smarter, save money and share more.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy hover:bg-navy-light text-white font-semibold text-sm shadow-card transition-colors"
                >
                  Explore Rentals <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  to="/dashboard/add-product"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-accent hover:bg-teal text-white font-semibold text-sm shadow-card transition-colors"
                >
                  <PlusCircle className="w-4 h-4" /> List Your Product
                </Link>
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: 0.55,
              delay: 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="lg:col-span-7 relative"
          >
            <div className="rounded-3xl overflow-hidden shadow-card-hover border border-surface-line bg-white animate-rc-float">
              <img
                src="/images/Home_Page _Logo.png"
                alt="Students sharing laptops, cameras, and campus gear"
                className="w-full h-[300px] sm:h-[380px] object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="max-w-market mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl sm:text-3xl text-navy">
            Popular Categories
          </h2>
          <Link
            to="/explore"
            className="text-sm font-semibold text-teal hover:text-navy inline-flex items-center gap-1 transition-colors"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {categories.map((cat, idx) => {
            const Icon = ICON_MAP[cat.icon] || Box;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.03, 0.2),
                }}
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  to={`/explore?category=${cat.slug}`}
                  className="bg-white rounded-2xl border border-surface-line hover:border-teal-accent/50 shadow-card hover:shadow-card-hover px-4 py-4 flex items-center gap-3 transition-all h-full"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-soft/75 text-teal flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-semibold text-ink leading-tight">
                    {cat.name}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* FEATURED RENTALS */}
      <section className="max-w-market mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl sm:text-3xl text-navy">
            Featured Rentals
          </h2>
          <Link
            to="/explore?sort=popular"
            className="text-sm font-semibold text-teal hover:text-navy inline-flex items-center gap-1 transition-colors"
          >
            Explore featured <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-2xl rc-skeleton" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY ADDED */}
      <section className="max-w-market mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl sm:text-3xl text-navy">
            Recently Added
          </h2>
          <Link
            to="/explore?sort=newest"
            className="text-sm font-semibold text-teal hover:text-navy inline-flex items-center gap-1 transition-colors"
          >
            See newest <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recent.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              index={i}
              badgeText={`Added ${timeAgo(p.created_at)}`}
            />
          ))}
        </div>
      </section>

      {/* POPULAR NEAR YOUR CAMPUS */}
      <section className="max-w-market mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-navy">
              Popular Near Your Campus
            </h2>
            <p className="text-sm text-ink-muted mt-0.5">
              Quick walk-up pickups around KBT College Of Engineering !
            </p>
          </div>
          <Link
            to="/explore?campus=KBT%20College%20of%20Engineering%20Nashik"
            className="text-sm font-semibold text-teal hover:text-navy inline-flex items-center gap-1 transition-colors"
          >
            Browse KBT College Of Engineering ! <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {nearby.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              whileHover={{ y: -2 }}
            >
              <Link
                to={`/products/${p.id}`}
                className="bg-white rounded-2xl border border-surface-line shadow-card hover:shadow-card-hover p-3 flex items-center gap-4 transition-all"
              >
                <img
                  src={p.primary_image}
                  alt={p.title}
                  className="w-24 h-20 rounded-xl object-cover bg-surface-low shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-teal truncate">
                    {p.campus_location}
                  </div>
                  <div className="font-semibold text-sm text-ink truncate mt-0.5">
                    {p.title}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-display text-base text-navy tabular-nums">
                      {formatMoney(p.daily_price)}
                      <span className="font-sans text-xs text-ink-soft font-normal">
                        /day
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-teal">
                      View Details
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
