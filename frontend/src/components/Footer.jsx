import React from 'react'
import { Link } from 'react-router-dom'
import { Instagram, Share2, Mail, ShieldCheck } from 'lucide-react'
import { RentCircleLogo } from './RentCircleLogo'

export function Footer() {
  return (
    <footer className="bg-navy text-slate-300 mt-16">
      <div className="max-w-market mx-auto px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-2">
          <RentCircleLogo dark subtitle="Rent Smart. Share More. Save Together." />
          <p className="mt-4 text-sm text-slate-300/90 max-w-md leading-relaxed">
            The trusted peer-to-peer student rental marketplace built exclusively for verified college communities.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm mb-3">Company</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/explore" className="hover:text-teal-container transition-colors">About RentCircle</Link></li>
            <li><Link to="/messages" className="hover:text-teal-container transition-colors">Contact</Link></li>
            <li><Link to="/verification" className="hover:text-teal-container transition-colors">Student Verification</Link></li>
            <li><Link to="/admin/login" className="hover:text-teal-container transition-colors inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Admin Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm mb-3">Legal & Social</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/explore" className="hover:text-teal-container transition-colors">Privacy Policy</Link></li>
            <li><Link to="/explore" className="hover:text-teal-container transition-colors">Terms and Conditions</Link></li>
          </ul>
          <div className="flex items-center gap-3 mt-4">
            <a href="#social" onClick={(e) => e.preventDefault()} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-teal-accent flex items-center justify-center transition-colors">
              <Instagram className="w-4 h-4 text-white" />
            </a>
            <a href="#share" onClick={(e) => e.preventDefault()} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-teal-accent flex items-center justify-center transition-colors">
              <Share2 className="w-4 h-4 text-white" />
            </a>
            <a href="mailto:support@rentcircle.edu" className="w-8 h-8 rounded-lg bg-white/10 hover:bg-teal-accent flex items-center justify-center transition-colors">
              <Mail className="w-4 h-4 text-white" />
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-market mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© 2026 RentCircle Inc. All rights reserved.</span>
          <span>Built for verified campus communities</span>
        </div>
      </div>
    </footer>
  )
}
