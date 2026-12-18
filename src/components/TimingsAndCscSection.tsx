import {
  Check,
  Clock,
  Landmark,
  MessageCircle,
  Moon,
  Phone,
  Printer,
  Sun,
  Sunrise,
} from 'lucide-react';
import {
  BATCH_TIMINGS,
  CSC_SERVICES,
  CYBER_SERVICES,
  PHONE_NUMBER,
  PHONE_TEL,
  buildWhatsAppUrl,
  type BatchTiming,
} from '../data/academyData';

interface TimingsAndCscSectionProps {
  selectedBatch: string;
  onSelectBatch: (batchValue: string) => void;
}

function BatchIcon({ icon }: { icon: BatchTiming['icon'] }) {
  switch (icon) {
    case 'sunrise':
      return <Sunrise className="w-7 h-7 text-amber" aria-hidden="true" />;
    case 'sun':
      return <Sun className="w-7 h-7 text-amber" aria-hidden="true" />;
    case 'sunny':
      return <Sun className="w-7 h-7 text-amber" aria-hidden="true" />;
    case 'clock':
      return <Clock className="w-7 h-7 text-royal-blue" aria-hidden="true" />;
    case 'moon':
      return <Moon className="w-7 h-7 text-navy" aria-hidden="true" />;
  }
}

export function TimingsAndCscSection({
  selectedBatch,
  onSelectBatch,
}: TimingsAndCscSectionProps) {
  const demoBannerWhatsAppUrl = buildWhatsAppUrl(
    'नमस्ते, मुझे 3 दिन की फ्री डेमो क्लास बुक करनी है।'
  );

  return (
    <>
      {/* 7. Batch Timings & Mid-Page Urgent CTA Banner */}
      <section id="timings" className="bg-white py-14 px-4">
        <div className="max-w-7xl mx-auto flex flex-col gap-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-[26px] leading-[36px] lg:text-[34px] lg:leading-[44px] font-bold text-navy text-balance">
              क्लास बैच टाइमिंग — अपनी सुविधानुसार बैच चुनें
            </h2>
            <p className="text-[17px] leading-[28px] text-light-on-surface-variant mt-2">
              स्कूल, कॉलेज या काम के साथ आसानी से पढ़ाई जारी रखें। किसी भी बैच पर क्लिक कर डेमो
              फॉर्म में चुनें।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {BATCH_TIMINGS.map((slot) => {
              const isSelected = selectedBatch === slot.bookingValue;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => onSelectBatch(slot.bookingValue)}
                  className={`rounded-2xl p-4 text-center flex flex-col items-center gap-2 transition-colors duration-150 ${
                    isSelected
                      ? 'bg-warm-cream border-2 border-royal-blue shadow-sm'
                      : 'bg-ice-blue border border-light-outline-variant hover:border-royal-blue'
                  }`}
                >
                  <BatchIcon icon={slot.icon} />
                  <h3 className="text-[18px] leading-[26px] font-semibold text-navy">
                    {slot.period}
                  </h3>
                  <p className="font-numeric text-[15px] font-semibold text-royal-blue tabular-nums">
                    {slot.time}
                  </p>
                  {isSelected && (
                    <span className="text-xs font-bold text-navy">चयनित बैच</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Full-Width Navy CTA Banner */}
          <div className="bg-navy text-white rounded-2xl p-6 lg:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="text-center lg:text-left max-w-2xl">
              <h3 className="text-[24px] leading-[34px] lg:text-[32px] lg:leading-[42px] font-bold text-white text-balance">
                क्या आप अभी भी सोच रहे हैं? पहले 3 दिन बिल्कुल फ्री डेमो क्लास लेकर खुद फर्क महसूस
                करें!
              </h3>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 shrink-0 w-full sm:w-auto">
              <a
                href={PHONE_TEL}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-yellow text-navy font-bold text-[15px] hover:bg-amber transition-colors whitespace-nowrap"
              >
                <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="font-numeric tabular-nums">कॉल करें: {PHONE_NUMBER}</span>
              </a>
              <a
                href={demoBannerWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-whatsapp text-white font-bold text-[15px] hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>WhatsApp बुकिंग</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CSC एवं साइबर कैफ़े सेवाएँ */}
      <section id="csc-cyber" className="bg-ice-blue py-14 px-4">
        <div className="max-w-7xl mx-auto flex flex-col gap-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-[26px] leading-[36px] lg:text-[34px] lg:leading-[44px] font-bold text-navy text-balance">
              CSC एवं साइबर कैफ़े सेवाएँ
            </h2>
            <p className="text-[17px] leading-[28px] text-light-on-surface-variant mt-2">
              एक ही जगह पर सभी सरकारी, ऑनलाइन और डिजिटल सेवाएँ।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* CSC Card */}
            <article className="bg-white rounded-2xl border border-light-outline-variant p-6 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-light-primary-container text-navy flex items-center justify-center shrink-0">
                  <Landmark className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-[20px] leading-[28px] font-bold text-navy">
                  CSC (सरकारी व डिजिटल सेवाएँ)
                </h3>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[15px] text-navy">
                {CSC_SERVICES.map((service) => (
                  <li key={service} className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-royal-blue shrink-0" aria-hidden="true" />
                    <span>{service}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* Cyber Cafe Card */}
            <article className="bg-white rounded-2xl border border-light-outline-variant p-6 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-warm-cream text-navy flex items-center justify-center shrink-0">
                  <Printer className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-[20px] leading-[28px] font-bold text-navy">
                  साइबर कैफ़े सुविधाएँ
                </h3>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[15px] text-navy">
                {CYBER_SERVICES.map((service) => (
                  <li key={service} className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-royal-blue shrink-0" aria-hidden="true" />
                    <span>{service}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
