import {
  BadgeCheck,
  Banknote,
  Clock,
  MapPin,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  Store,
} from 'lucide-react';
import type { PublicShowroomConfig } from '../types/showroom';
import { ChristmasBellSvg, ChristmasTreeSvg } from './ChristmasDecor';

interface ShowroomInfoFooterProps {
  config: PublicShowroomConfig;
}

export function ShowroomInfoFooter({ config }: ShowroomInfoFooterProps) {
  const waHref = `https://wa.me/${config.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Hello ${config.showroomName}, I saw your TV & Coolers catalog and want to enquire.`
  )}`;

  return (
    <footer
      id="showroom-info"
      className="bg-gradient-to-b from-[#07221A] to-[#041510] text-emerald-50/85 border-t-4 border-[#B91C1C] no-print"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-24 lg:py-12">
        {/* Trust Pillars */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-10 border-b border-emerald-800/60">
          {[
            {
              icon: Banknote,
              title: 'Cash Only • No EMI',
              desc: '100% showcase catalog. No EMI or card/UPI checkout — pay Cash Only at our showroom.',
            },
            {
              icon: Store,
              title: 'Live In-Store Demo',
              desc: 'Compare picture quality, cooling & noise side by side before choosing.',
            },
            {
              icon: BadgeCheck,
              title: 'Official AN Electronic Warranty',
              desc: 'Genuine GST invoice and official service installation support.',
            },
            {
              icon: RefreshCw,
              title: 'Old Appliance Exchange',
              desc: 'Instant valuation on your old TV or air cooler against Cash showroom billing (No EMI).',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-[#0D3127]/90 border border-emerald-700/50 p-4 space-y-1.5"
              >
                <Icon className="w-5 h-5 text-amber-400" />
                <h3 className="font-display font-bold text-white text-sm">{pillar.title}</h3>
                <p className="text-xs text-emerald-100/75 leading-relaxed">{pillar.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="grid md:grid-cols-12 gap-8 pt-10">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/images/an-logo.png"
                alt={config.showroomName}
                className="w-11 h-11 rounded-xl bg-white p-1.5 object-contain shadow-sm shrink-0"
              />
              <div>
                <div className="font-display font-extrabold text-lg text-white flex items-center gap-2">
                  <span>{config.showroomName}</span>
                  <ChristmasTreeSvg className="w-5 h-5 shrink-0" />
                  <ChristmasBellSvg className="w-5 h-5 shrink-0" />
                </div>
                <div className="text-xs text-amber-200/80">{config.tagline}</div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
              Customer-only digital catalog to preview TV and Air Cooler photos, full specifications,
              and live showroom prices. Submit a free booking form to reserve your demo or request a callback.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <h4 className="font-display font-bold text-white">Showroom Location & Timings</h4>
            <p className="flex items-start gap-2 text-xs sm:text-sm text-slate-300">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>
                {config.address}, {config.city}
              </span>
            </p>
            <p className="flex items-center gap-2 text-xs sm:text-sm text-slate-300">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{config.openingHours}</span>
            </p>
            <a
              href={config.mapLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 pt-1"
            >
              Open in Google Maps →
            </a>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="font-display font-bold text-white text-sm">Direct Desk Contact</h4>
            <div className="flex flex-col gap-2">
              <a
                href={`tel:${config.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white"
              >
                <PhoneCall className="w-4 h-4 text-blue-400" />
                <span>{config.phone}</span>
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/30 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-emerald-300"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Showroom</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} {config.showroomName}. Display & Booking Portal Only.
          </span>
          <span className="text-slate-400">
            Cash Only at Showroom (No EMI) • Zero Online Payment
          </span>
        </div>
      </div>
    </footer>
  );
}
