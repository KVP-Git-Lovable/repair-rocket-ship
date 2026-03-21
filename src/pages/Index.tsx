import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Wrench, Ticket, Calendar, Users, MapPin, ClipboardCheck, Package, FileText,
  Star, Shield, TrendingUp, BarChart3, Clock, BookOpen, Video, AlertTriangle,
  CheckCircle2, ArrowRight, ChevronRight, Zap, Award, Globe, Headphones,
  Settings, Database, UserCheck, Layers, ExternalLink, Check, X, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const }
  })
};

const solutionModules = [
  {
    icon: Ticket, title: "Service Ticket Management",
    desc: "End-to-end ticket lifecycle from creation to closure with SLA tracking, auto-assignment, and real-time status updates.",
    features: ["Auto SLA from contracts", "Map view with filters", "Ticket lifecycle tracking", "Multi-type: Issue & PM"]
  },
  {
    icon: Calendar, title: "Preventive Maintenance",
    desc: "Calendar-based PM scheduling with auto-ticket generation, contract-linked schedules, and recurring templates.",
    features: ["Monthly calendar view", "Auto-generate tickets", "Contract-linked schedules", "Recurring templates"]
  },
  {
    icon: Users, title: "Workforce Management",
    desc: "Complete engineer profiles with competency scoring, dispatcher coordination, and team assignment management.",
    features: ["Competency scoring", "Skill & certification tracking", "Dispatcher-engineer linking", "Performance analytics"]
  },
  {
    icon: Package, title: "Asset & Product Master",
    desc: "Full asset lifecycle management linked to products, categories, customers, and service history.",
    features: ["Product catalog", "Category management", "Asset lifecycle tracking", "Service history linkage"]
  },
  {
    icon: ClipboardCheck, title: "Checklist & Compliance",
    desc: "Template-based checklists tied to asset type and service category with photo capture and notes.",
    features: ["Asset-specific templates", "Photo & notes per item", "Execution on tickets", "Compliance tracking"]
  },
  {
    icon: BookOpen, title: "Knowledge Base",
    desc: "Wiki-style knowledge management with auto-suggested articles, FAQs, video tutorials, and community comments.",
    features: ["Auto-suggest on tickets", "FAQ & video support", "Community comments", "Like/dislike feedback"]
  },
  {
    icon: Shield, title: "Contracts & Warranty",
    desc: "Service contract management with covered assets, SLA terms, PM schedules, and billing frequency.",
    features: ["Multi-asset contracts", "SLA auto-population", "PM frequency config", "Auto-renewal tracking"]
  },
  {
    icon: MapPin, title: "Field Operations",
    desc: "GPS-based check-in/out, bag inventory with requisition workflow, and expense management for field teams.",
    features: ["GPS check-in/out", "Bag inventory tracking", "Requisition workflow", "Expense claims"]
  }
];

const featureHighlights = [
  { icon: Zap, title: "AI-Powered Guidance", desc: "Smart article suggestions, competency scoring, and SLA auto-population powered by intelligent algorithms." },
  { icon: Globe, title: "Map-Based Visibility", desc: "Real-time geographic view of all service tickets with region, status, and priority filters." },
  { icon: Clock, title: "SLA & Lifecycle Tracking", desc: "Automatic SLA from contracts, ticket age tracking, and complete lifecycle from open to close." },
  { icon: Award, title: "Competency Engine", desc: "Auto-calculated competency scores and levels for engineers based on resolution data and feedback." },
  { icon: TrendingUp, title: "Revenue & Expense Tracking", desc: "Link spare part invoices and expenses directly to engineers and tickets for full cost visibility." },
  { icon: Headphones, title: "Escalation & Video Call", desc: "L1/L2 escalation workflow with integrated video calling for expert remote assistance." },
];

const editions = [
  {
    name: "Starter",
    tagline: "For growing service teams",
    color: "from-blue-500 to-blue-600",
    features: [
      { text: "Service Ticket Management", included: true },
      { text: "Customer & Asset Master", included: true },
      { text: "Product & Category Catalog", included: true },
      { text: "Basic Checklist Execution", included: true },
      { text: "Check-in / Check-out", included: true },
      { text: "Knowledge Base (View)", included: true },
      { text: "Preventive Maintenance", included: false },
      { text: "Contract & SLA Management", included: false },
      { text: "Workforce Competency Engine", included: false },
      { text: "Escalation & Video Call", included: false },
      { text: "Advanced Analytics", included: false },
      { text: "API & Integrations", included: false },
    ]
  },
  {
    name: "Professional",
    tagline: "For established service operations",
    color: "from-amber-500 to-amber-600",
    popular: true,
    features: [
      { text: "Everything in Starter", included: true },
      { text: "Preventive Maintenance Calendar", included: true },
      { text: "Contract & SLA Management", included: true },
      { text: "Spare Parts & Bag Inventory", included: true },
      { text: "Knowledge Base (Full CRUD)", included: true },
      { text: "Feedback & Case Closure", included: true },
      { text: "Defect Reporting to R&D", included: true },
      { text: "Invoice & Expense Management", included: true },
      { text: "Workforce Competency Engine", included: false },
      { text: "Escalation & Video Call", included: false },
      { text: "Advanced Analytics", included: false },
      { text: "API & Integrations", included: false },
    ]
  },
  {
    name: "Enterprise",
    tagline: "For large-scale field operations",
    color: "from-violet-500 to-violet-600",
    features: [
      { text: "Everything in Professional", included: true },
      { text: "Workforce Competency Engine", included: true },
      { text: "Engineer Certification Mgmt", included: true },
      { text: "Dispatcher-Engineer Linking", included: true },
      { text: "L1/L2 Escalation Workflow", included: true },
      { text: "Expert Video Call Support", included: true },
      { text: "Advanced Map Analytics", included: true },
      { text: "Revenue & Cost per Engineer", included: true },
      { text: "Custom Checklist Templates", included: true },
      { text: "Multi-region Management", included: true },
      { text: "Advanced Analytics & Reports", included: true },
      { text: "API & Custom Integrations", included: true },
    ]
  }
];

const comparisonRows = [
  { feature: "Service Tickets", starter: true, pro: true, enterprise: true },
  { feature: "Customer & Asset Master", starter: true, pro: true, enterprise: true },
  { feature: "Product Catalog", starter: true, pro: true, enterprise: true },
  { feature: "Check-in / Check-out", starter: true, pro: true, enterprise: true },
  { feature: "Basic Checklists", starter: true, pro: true, enterprise: true },
  { feature: "PM Calendar & Scheduling", starter: false, pro: true, enterprise: true },
  { feature: "Contract & SLA Management", starter: false, pro: true, enterprise: true },
  { feature: "Spare Parts & Bag Inventory", starter: false, pro: true, enterprise: true },
  { feature: "Knowledge Base (Full)", starter: false, pro: true, enterprise: true },
  { feature: "Feedback & Case Closure", starter: false, pro: true, enterprise: true },
  { feature: "Invoicing & Expenses", starter: false, pro: true, enterprise: true },
  { feature: "Defect Reporting", starter: false, pro: true, enterprise: true },
  { feature: "Competency Engine", starter: false, pro: false, enterprise: true },
  { feature: "Certifications Mgmt", starter: false, pro: false, enterprise: true },
  { feature: "Escalation & Video Call", starter: false, pro: false, enterprise: true },
  { feature: "Map Analytics", starter: false, pro: false, enterprise: true },
  { feature: "API & Integrations", starter: false, pro: false, enterprise: true },
];

const industries = [
  { title: "HVAC & Cooling", tags: ["PM Scheduling", "Asset Tracking", "Checklists"] },
  { title: "Elevator & Lifts", tags: ["Compliance", "Safety Checklists", "Contract SLA"] },
  { title: "Medical Equipment", tags: ["Calibration", "Certifications", "Audit Trail"] },
  { title: "Power & Energy", tags: ["Preventive Maintenance", "Remote Monitoring", "Escalation"] },
  { title: "Industrial Machinery", tags: ["Spare Parts", "Defect Reporting", "R&D Feedback"] },
  { title: "IT Infrastructure", tags: ["SLA Tracking", "Multi-site", "Knowledge Base"] },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-[hsl(220,20%,7%)] text-[hsl(210,15%,90%)]">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-[hsl(220,15%,14%)] bg-[hsl(220,20%,7%)]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
              <Wrench size={18} className="text-white" />
            </div>
            <div>
              <span className="font-semibold text-white text-lg tracking-tight">FieldServ</span>
              <span className="text-amber-500 font-semibold text-lg">.Pro</span>
              <p className="text-[10px] uppercase tracking-[0.15em] text-[hsl(215,12%,50%)] leading-none -mt-0.5">Field Service Platform</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-[hsl(210,15%,65%)]">
            <a href="#solutions" className="hover:text-white transition-colors">Solutions</a>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#editions" className="hover:text-white transition-colors">Editions</a>
            <a href="#industries" className="hover:text-white transition-colors">Industries</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="text-[hsl(210,15%,75%)] hover:text-white hover:bg-[hsl(220,15%,14%)]">
                Login
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-amber-500/5 via-transparent to-transparent" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center relative">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
            <Badge className="bg-[hsl(220,15%,14%)] text-amber-500 border-amber-500/20 mb-6 py-1.5 px-4 text-xs">
              <Sparkles size={12} className="mr-1.5" /> AI-Powered Field Service Platform
            </Badge>
          </motion.div>
          <motion.h1 initial="hidden" animate="visible" variants={fadeUp} custom={1}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight tracking-tight mb-4">
            Manage Your Field Service<br />
            <span className="bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
              Operations Intelligently
            </span>
          </motion.h1>
          <motion.p initial="hidden" animate="visible" variants={fadeUp} custom={2}
            className="text-lg sm:text-xl text-[hsl(210,15%,60%)] max-w-2xl mx-auto mb-4">
            <span className="font-medium text-white">Tickets</span> • <span className="font-medium text-white">PM Scheduling</span> • <span className="font-medium text-white">Workforce</span> • <span className="font-medium text-white">Assets</span> • <span className="font-medium text-white">Contracts</span> — all in one platform that guides your team to deliver exceptional service.
          </motion.p>
          <motion.p initial="hidden" animate="visible" variants={fadeUp} custom={3}
            className="text-[hsl(215,12%,50%)] mb-8 text-sm">
            From ticket creation to case closure — every step is tracked, measured, and optimized.
          </motion.p>
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={4}
            className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/auth">
              <Button size="lg" className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0 px-8 h-12 text-base">
                Get Started <ArrowRight size={16} className="ml-1" />
              </Button>
            </Link>
            <a href="#solutions">
              <Button size="lg" variant="outline" className="border-[hsl(220,15%,20%)] text-[hsl(210,15%,75%)] hover:bg-[hsl(220,15%,14%)] hover:text-white px-8 h-12 text-base bg-transparent">
                Explore Solutions
              </Button>
            </a>
          </motion.div>
        </div>
      </section>

      {/* Solutions */}
      <section id="solutions" className="py-20 border-t border-[hsl(220,15%,12%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-amber-500 text-sm font-medium mb-2 uppercase tracking-wider">Complete Platform</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Everything You Need to Run Field Service</h2>
            <p className="text-[hsl(210,15%,55%)] max-w-2xl mx-auto">Eight powerful modules working together to give you complete visibility and control over every aspect of your service operations.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {solutionModules.map((mod, i) => (
              <motion.div key={mod.title} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
                className="bg-[hsl(220,18%,10%)] border border-[hsl(220,15%,14%)] rounded-xl p-6 hover:border-amber-500/30 transition-all group">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-colors">
                  <mod.icon size={20} className="text-amber-500" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-2">{mod.title}</h3>
                <p className="text-xs text-[hsl(210,15%,50%)] mb-4 leading-relaxed">{mod.desc}</p>
                <ul className="space-y-1.5">
                  {mod.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs text-[hsl(210,15%,60%)]">
                      <CheckCircle2 size={12} className="text-amber-500/70 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="py-20 bg-[hsl(220,22%,6%)] border-t border-[hsl(220,15%,12%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-amber-500 text-sm font-medium mb-2 uppercase tracking-wider">Intelligent Features</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Tools That Guide, Not Just Track</h2>
            <p className="text-[hsl(210,15%,55%)] max-w-2xl mx-auto">Every feature is built to make your service team smarter, faster, and more productive.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featureHighlights.map((feat, i) => (
              <motion.div key={feat.title} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
                className="flex gap-4 p-5 rounded-xl border border-[hsl(220,15%,14%)] bg-[hsl(220,18%,9%)] hover:border-amber-500/20 transition-all">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/15 to-amber-600/5 flex items-center justify-center shrink-0">
                  <feat.icon size={18} className="text-amber-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm mb-1">{feat.title}</h3>
                  <p className="text-xs text-[hsl(210,15%,50%)] leading-relaxed">{feat.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Editions */}
      <section id="editions" className="py-20 border-t border-[hsl(220,15%,12%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-amber-500 text-sm font-medium mb-2 uppercase tracking-wider">Choose Your Plan</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Three Editions, One Platform</h2>
            <p className="text-[hsl(210,15%,55%)] max-w-2xl mx-auto">Start with what you need today and scale as your operations grow. Every edition includes core service management.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 mb-16">
            {editions.map((ed, i) => (
              <motion.div key={ed.name} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
                className={`relative bg-[hsl(220,18%,10%)] border rounded-xl p-6 ${ed.popular ? 'border-amber-500/50 ring-1 ring-amber-500/20' : 'border-[hsl(220,15%,14%)]'}`}>
                {ed.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-white border-0 text-[10px] px-3">Most Popular</Badge>
                  </div>
                )}
                <div className={`inline-block bg-gradient-to-r ${ed.color} bg-clip-text text-transparent font-bold text-lg mb-1`}>{ed.name}</div>
                <p className="text-xs text-[hsl(210,15%,50%)] mb-5">{ed.tagline}</p>
                <ul className="space-y-2.5 mb-6">
                  {ed.features.map(f => (
                    <li key={f.text} className="flex items-center gap-2.5 text-xs">
                      {f.included ? <Check size={14} className="text-emerald-500 shrink-0" /> : <X size={14} className="text-[hsl(220,15%,25%)] shrink-0" />}
                      <span className={f.included ? 'text-[hsl(210,15%,70%)]' : 'text-[hsl(220,15%,30%)]'}>{f.text}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/auth">
                  <Button className={`w-full ${ed.popular ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0' : 'bg-[hsl(220,15%,14%)] hover:bg-[hsl(220,15%,18%)] text-white border border-[hsl(220,15%,20%)]'}`} size="sm">
                    Get Started <ChevronRight size={14} className="ml-1" />
                  </Button>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Comparison Table */}
          <div className="bg-[hsl(220,18%,9%)] border border-[hsl(220,15%,14%)] rounded-xl overflow-hidden">
            <div className="p-5 border-b border-[hsl(220,15%,14%)]">
              <h3 className="font-semibold text-white text-sm">Feature Comparison</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[hsl(220,15%,14%)]">
                    <th className="text-left py-3 px-5 text-[hsl(210,15%,50%)] font-medium">Feature</th>
                    <th className="text-center py-3 px-4 text-blue-400 font-medium">Starter</th>
                    <th className="text-center py-3 px-4 text-amber-500 font-medium">Professional</th>
                    <th className="text-center py-3 px-4 text-violet-400 font-medium">Enterprise</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row, i) => (
                    <tr key={row.feature} className={`border-b border-[hsl(220,15%,12%)] ${i % 2 === 0 ? '' : 'bg-[hsl(220,18%,8%)]'}`}>
                      <td className="py-2.5 px-5 text-[hsl(210,15%,65%)]">{row.feature}</td>
                      <td className="text-center py-2.5 px-4">{row.starter ? <Check size={14} className="text-emerald-500 mx-auto" /> : <X size={14} className="text-[hsl(220,15%,25%)] mx-auto" />}</td>
                      <td className="text-center py-2.5 px-4">{row.pro ? <Check size={14} className="text-emerald-500 mx-auto" /> : <X size={14} className="text-[hsl(220,15%,25%)] mx-auto" />}</td>
                      <td className="text-center py-2.5 px-4">{row.enterprise ? <Check size={14} className="text-emerald-500 mx-auto" /> : <X size={14} className="text-[hsl(220,15%,25%)] mx-auto" />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section id="industries" className="py-20 bg-[hsl(220,22%,6%)] border-t border-[hsl(220,15%,12%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-amber-500 text-sm font-medium mb-2 uppercase tracking-wider">Industry Solutions</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Built for Your Industry</h2>
            <p className="text-[hsl(210,15%,55%)] max-w-2xl mx-auto">Pre-configured workflows designed for specific industry needs.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {industries.map((ind, i) => (
              <motion.div key={ind.title} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
                className="bg-[hsl(220,18%,10%)] border border-[hsl(220,15%,14%)] rounded-xl p-5 hover:border-amber-500/20 transition-all">
                <h3 className="font-semibold text-white text-sm mb-3">{ind.title}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {ind.tags.map(t => (
                    <span key={t} className="text-[10px] px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500/80 border border-amber-500/10">{t}</span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 border-t border-[hsl(220,15%,12%)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-amber-500 text-sm font-medium mb-3 uppercase tracking-wider">Ready to Transform?</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            One Platform.<br />
            <span className="bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">Complete Field Service Control.</span>
          </h2>
          <p className="text-[hsl(210,15%,55%)] mb-8 max-w-lg mx-auto">
            From ticket creation to case closure — manage your entire service operation with intelligence built in.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/auth">
              <Button size="lg" className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0 px-8 h-12 text-base">
                Start Free Trial <ArrowRight size={16} className="ml-1" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="border-[hsl(220,15%,20%)] text-[hsl(210,15%,75%)] hover:bg-[hsl(220,15%,14%)] hover:text-white px-8 h-12 text-base bg-transparent">
              Schedule Demo
            </Button>
          </div>
          <div className="flex items-center justify-center gap-6 mt-8 text-xs text-[hsl(210,15%,45%)]">
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-500" /> No credit card required</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-500" /> 14-day free trial</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-emerald-500" /> Full feature access</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[hsl(220,15%,12%)] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
              <Wrench size={14} className="text-white" />
            </div>
            <span className="font-semibold text-white text-sm">FieldServ<span className="text-amber-500">.Pro</span></span>
          </div>
          <p className="text-xs text-[hsl(210,15%,40%)]">© 2026 FieldServ Pro. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs text-[hsl(210,15%,45%)]">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
