import {
  BadgeCheck,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { PublicShowroomConfig } from '../types/showroom';

interface ShowroomInfoFooterProps {
  config: PublicShowroomConfig;
  onOpenAdmin: () => void;
}

export function ShowroomInfoFooter({ config, onOpenAdmin }: ShowroomInfoFooterProps) {
  const waHref = `https://wa.me/${config.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    `Hello ${config.showroomName}, I saw your TV & Home Appliances catalog and want to enquire.`
  )}`;

  return (
    <footer id="showroom-info" className="bg-slate-950 text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {/* Trust Pillars */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-10 border-b border-slate-800">
          {[
            {
              icon: ShieldCheck,
              title: 'Zero Online Purchase',
              desc: '100% showcase catalog. No card/UPI checkout — pay directly at the showroom.',
            },
            {
              icon: Store,
              title: 'Live In-Store Demo',
              desc: 'Compare picture quality, cooling & noise side by side before choosing.',
            },
            {
              icon: BadgeCheck,
              title: 'Authorized Brand Warranty',
              desc: 'Genuine GST invoice and official brand installation support.',
            },
            {
              icon: RefreshCw,
              title: 'Exchange & Easy EMI',
              desc: 'Instant valuation on old TV/fridge/washer and 0% down payment options.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-1.5"
              >
                <Icon className="w-5 h-5 text-blue-400" />
                <h3 className="font-display font-bold text-white text-sm">{pillar.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{pillar.desc}</p>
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
                <div className="font-display font-extrabold text-lg text-white">
                  {config.showroomName}
                </div>
                <div className="text-xs text-slate-400">{config.tagline}</div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md">
              Customer-only digital catalog to preview TV and home appliance photos, full specifications,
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
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Showroom Staff / Owner Portal</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
