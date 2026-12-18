import { useState } from 'react';
import { CheckCircle2, Flame, Laptop, MessageCircle } from 'lucide-react';
import {
  HERO_IMAGE_FALLBACK,
  HERO_IMAGE_PRIMARY,
  buildWhatsAppUrl,
} from '../data/academyData';

export function HeroSection() {
  const [imgSrc, setImgSrc] = useState(HERO_IMAGE_PRIMARY);
  const [imgFailedAll, setImgFailedAll] = useState(false);

  const heroWhatsAppUrl = buildWhatsAppUrl(
    'नमस्ते Digital Sarthi Academy, मुझे कंप्यूटर कोर्स और 3 दिन फ्री डेमो क्लास की जानकारी चाहिए।'
  );

  const handleImgError = () => {
    if (imgSrc === HERO_IMAGE_PRIMARY) {
      setImgSrc(HERO_IMAGE_FALLBACK);
    } else {
      setImgFailedAll(true);
    }
  };

  return (
    <section className="bg-white py-10 lg:py-16 px-4 border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Copy */}
        <div className="lg:col-span-7 flex flex-col items-start gap-4">
          <div
            role="status"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-warm-cream border border-amber text-light-on-tertiary-container font-semibold text-xs"
          >
            <Flame className="w-4 h-4 text-amber shrink-0" aria-hidden="true" />
            <span>एडमिशन ओपन — पहले 20 छात्रों के लिए रजिस्ट्रेशन बिल्कुल FREE!</span>
          </div>

          <h1 className="font-display text-[30px] leading-[40px] lg:text-[44px] lg:leading-[56px] font-extrabold tracking-tight text-navy text-balance">
            गाँव का युवा, डिजिटल बनेगा —{' '}
            <span className="inline-block bg-yellow text-navy px-3 py-0.5 rounded-md mt-1">
              भविष्य सँवरेगा!
            </span>
          </h1>

          <p className="text-[17px] leading-[28px] text-light-on-surface-variant max-w-prose">
            पोटमदगा और दुलमी के छात्रों के लिए 100% प्रैक्टिकल कंप्यूटर ट्रेनिंग, AI स्किल्स, स्पोकन
            इंग्लिश और ऑफिस जॉब की पूरी तैयारी — आसान मासिक किस्तों में।
          </p>

          <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
            <a
              href="#booking"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-yellow text-navy font-bold text-[15px] shadow-sm hover:bg-amber transition-colors duration-150 whitespace-nowrap"
            >
              <span>फ्री डेमो क्लास बुक करें →</span>
            </a>

            <a
              href={heroWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-whatsapp text-white font-bold text-[15px] shadow-sm hover:opacity-95 transition-opacity duration-150 whitespace-nowrap"
            >
              <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>WhatsApp पर जानकारी लें</span>
            </a>
          </div>

          {/* Trust Micro-Strip */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[15px] text-navy font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-whatsapp shrink-0" aria-hidden="true" />
              <span>3 दिन फ्री डेमो क्लास</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-whatsapp shrink-0" aria-hidden="true" />
              <span>फ्री PDF स्टडी मटेरियल</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-whatsapp shrink-0" aria-hidden="true" />
              <span>सर्टिफिकेट शामिल</span>
            </span>
          </div>
        </div>

        {/* Right Visual */}
        <div className="lg:col-span-5">
          <div className="relative bg-ice-blue p-3 rounded-2xl border border-light-outline-variant shadow-md">
            {!imgFailedAll ? (
              <img
                src={imgSrc}
                onError={handleImgError}
                referrerPolicy="no-referrer"
                alt="Digital Sarthi Academy कंप्यूटर लैब में प्रैक्टिकल सीखते हुए छात्र"
                className="w-full h-72 sm:h-80 lg:h-96 object-cover rounded-xl"
              />
            ) : (
              <div className="w-full h-72 sm:h-80 lg:h-96 rounded-xl bg-gradient-to-br from-navy to-royal-blue text-white flex flex-col items-center justify-center p-6 text-center gap-3">
                <Laptop className="w-14 h-14 text-yellow" aria-hidden="true" />
                <p className="font-numeric font-bold text-lg">Digital Sarthi Academy Lab</p>
                <p className="text-sm text-light-primary-container">
                  100% प्रैक्टिकल कंप्यूटर ट्रेनिंग • पोटमदगा, दुलमी
                </p>
              </div>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="bg-white rounded-lg p-2.5 border border-light-outline-variant text-center shadow-sm">
                <span className="font-semibold text-xs text-navy block">100% प्रैक्टिकल ट्रेनिंग</span>
              </div>
              <div className="bg-warm-cream rounded-lg p-2.5 border border-amber text-center shadow-sm">
                <span className="font-semibold text-xs text-navy block">आसान मासिक किस्त</span>
              </div>
              <div className="bg-white rounded-lg p-2.5 border border-light-outline-variant text-center shadow-sm">
                <span className="font-semibold text-xs text-navy block">मॉडर्न कंप्यूटर लैब</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
