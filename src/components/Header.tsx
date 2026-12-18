import { useState } from 'react';
import { GraduationCap, Laptop, MapPin, Menu, Phone, X } from 'lucide-react';
import { PHONE_NUMBER, PHONE_TEL } from '../data/academyData';

const NAV_LINKS = [
  { href: '#courses', label: 'कोर्स एवं फीस' },
  { href: '#combos', label: 'कॉम्बो ऑफर्स' },
  { href: '#timings', label: 'बैच टाइमिंग' },
  { href: '#csc-cyber', label: 'CSC सेवाएँ' },
  { href: '#booking', label: 'संपर्क' },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* 1. Top Announcement Bar */}
      <div className="bg-navy text-white py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-yellow shrink-0" aria-hidden="true" />
            <span>पोटमदगा, पोस्ट ऑफिस के सामने, दुलमी, रामगढ़</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={PHONE_TEL}
              className="inline-flex items-center gap-1.5 hover:text-yellow transition-colors duration-150 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-yellow shrink-0" aria-hidden="true" />
              <span>
                कॉल करें: <span className="font-numeric tabular-nums">{PHONE_NUMBER}</span>
              </span>
            </a>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-yellow font-semibold whitespace-nowrap">
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>नए बैच चालू हैं!</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 bg-white border-b border-light-outline-variant shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-2.5 lg:py-3 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-navy rounded-md shrink-0"
          >
            <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-md bg-navy text-white flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5 text-yellow" aria-hidden="true" />
            </div>
            <div>
              <span className="font-numeric font-bold text-base lg:text-lg text-navy block leading-tight whitespace-nowrap">
                Digital Sarthi Academy
              </span>
              <span className="text-xs text-light-on-surface-variant block whitespace-nowrap">
                पोटमदगा • दुलमी • रामगढ़
              </span>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-6" aria-label="मुख्य नेविगेशन">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[15px] font-bold text-navy hover:text-royal-blue transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#booking"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-yellow text-navy font-bold text-[15px] shadow-sm hover:bg-amber transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              3 दिन फ्री डेमो बुक करें
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'मेनू बंद करें' : 'मेनू खोलें'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container transition-colors duration-150"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div
            id="mobile-nav"
            className="lg:hidden border-t border-light-outline-variant bg-white px-4 py-4"
          >
            <nav className="flex flex-col gap-2" aria-label="मोबाइल नेविगेशन">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 rounded-md font-bold text-[15px] text-navy hover:bg-ice-blue transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#booking"
                onClick={() => setMobileOpen(false)}
                className="mt-1 inline-flex items-center justify-center py-3 px-4 rounded-md bg-yellow text-navy font-bold text-[15px] hover:bg-amber transition-colors"
              >
                3 दिन फ्री डेमो बुक करें
              </a>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
