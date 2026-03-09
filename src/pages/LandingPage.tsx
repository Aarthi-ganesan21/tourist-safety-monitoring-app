import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Shield, MapPin, AlertTriangle, Activity, Navigation, CheckCircle2, ArrowRight, Globe, Users, ShieldAlert } from 'lucide-react';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-50 rounded-full blur-[120px] opacity-60 animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-50 rounded-full blur-[120px] opacity-60" />
        </div>

        <div className="max-w-7xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-6">
              <Shield className="w-3 h-3" />
              Your Global Safety Companion
            </span>
            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight text-zinc-900 mb-8 leading-[1.1]">
              Travel with Confidence, <br />
              <span className="text-emerald-600">Stay Protected Everywhere.</span>
            </h1>
            <p className="max-w-2xl mx-auto text-lg text-zinc-600 mb-10 leading-relaxed">
              The ultimate real-time safety monitoring system for tourists. 
              Connect with local authorities, track your journey, and get instant help when you need it most.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/auth"
                className="w-full sm:w-auto px-8 py-4 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-200 flex items-center justify-center gap-2 group"
              >
                Get Started Free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a
                href="#features"
                className="w-full sm:w-auto px-8 py-4 bg-white text-zinc-600 border border-zinc-200 rounded-2xl font-bold hover:bg-zinc-50 transition-all flex items-center justify-center gap-2"
              >
                How it works
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-20 relative max-w-5xl mx-auto"
          >
            <div className="aspect-[16/9] bg-zinc-100 rounded-3xl border border-zinc-200 shadow-2xl overflow-hidden relative group">
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 opacity-40">
                  <Navigation className="w-16 h-16 text-zinc-400" />
                  <span className="font-mono text-sm uppercase tracking-widest">Interactive Dashboard Preview</span>
                </div>
              </div>
              
              {/* Floating UI Elements */}
              <div className="absolute top-8 left-8 bg-white/90 backdrop-blur p-4 rounded-2xl shadow-xl border border-white/20 hidden md:block">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-zinc-900 uppercase">Live Tracking</span>
                </div>
                <div className="text-sm font-medium text-zinc-500">Location: Paris, France</div>
              </div>

              <div className="absolute bottom-8 right-8 bg-red-600 p-4 rounded-2xl shadow-xl border border-red-500 hidden md:block">
                <div className="flex items-center gap-3 text-white">
                  <ShieldAlert className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase">Panic Mode Active</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-zinc-50 border-y border-zinc-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-3xl lg:text-4xl font-bold text-zinc-900 mb-4">Built for Modern Travelers</h2>
            <p className="text-zinc-500 max-w-xl mx-auto">Advanced safety features that keep you connected to help, no matter where your adventure takes you.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: <Activity className="w-6 h-6 text-emerald-600" />,
                title: "Live Tracking",
                desc: "Real-time location sharing with trusted authorities and emergency contacts."
              },
              {
                icon: <ShieldAlert className="w-6 h-6 text-red-600" />,
                title: "Panic Button",
                desc: "Instant emergency trigger that sends your precise coordinates to local police."
              },
              {
                icon: <MapPin className="w-6 h-6 text-blue-600" />,
                title: "Geo-Fencing",
                desc: "Automatic warnings when you enter known high-risk or unsafe zones."
              },
              {
                icon: <Users className="w-6 h-6 text-purple-600" />,
                title: "Authority Network",
                desc: "Direct connection to a verified network of local safety officers."
              },
              {
                icon: <Globe className="w-6 h-6 text-orange-600" />,
                title: "Global Coverage",
                desc: "Works seamlessly across international borders with local support."
              },
              {
                icon: <CheckCircle2 className="w-6 h-6 text-emerald-600" />,
                title: "Incident Reports",
                desc: "Easy reporting system for non-emergency issues with photo support."
              }
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -5 }}
                className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm hover:shadow-xl hover:shadow-zinc-200/50 transition-all"
              >
                <div className="bg-zinc-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-zinc-900 mb-3">{feature.title}</h3>
                <p className="text-zinc-500 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-12 text-center">
            {[
              { label: "Active Users", value: "50k+" },
              { label: "Countries", value: "120+" },
              { label: "Incidents Resolved", value: "15k+" },
              { label: "Safety Score", value: "99.9%" }
            ].map((stat, idx) => (
              <div key={idx}>
                <div className="text-4xl font-bold text-zinc-900 mb-2">{stat.value}</div>
                <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto bg-zinc-900 rounded-[2.5rem] p-12 lg:p-20 text-center relative overflow-hidden shadow-2xl shadow-zinc-300">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px]" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[80px]" />
          
          <h2 className="text-3xl lg:text-5xl font-bold text-white mb-8 leading-tight">
            Ready to explore the world <br />
            with peace of mind?
          </h2>
          <p className="text-zinc-400 mb-10 max-w-lg mx-auto">
            Join thousands of travelers who trust TouristSafety for their global adventures. 
            Setup takes less than 2 minutes.
          </p>
          <Link
            to="/auth"
            className="inline-flex items-center gap-2 px-10 py-5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-900/20"
          >
            Create Your Account
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-zinc-100">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 p-1.5 rounded-lg">
              <Shield className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-zinc-900 tracking-tight">TouristSafety</span>
          </div>
          
          <div className="flex items-center gap-8 text-sm font-medium text-zinc-500">
            <a href="#" className="hover:text-zinc-900 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-900 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-zinc-900 transition-colors">Contact Support</a>
          </div>

          <div className="text-xs text-zinc-400 font-medium">
            © 2026 TouristSafety. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
