import { CheckCircle2 } from 'lucide-react';
import { COMBOS, buildWhatsAppUrl } from '../data/academyData';

interface CombosSectionProps {
  onBookInForm: (courseOptionValue: string) => void;
}

export function CombosSection({ onBookInForm }: CombosSectionProps) {
  return (
    <section id="combos" className="bg-ice-blue py-14 px-4">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-[26px] leading-[36px] lg:text-[34px] lg:leading-[44px] font-bold text-navy text-balance">
            कॉम्बो ऑफर्स — अधिक सीखें, कम खर्च करें!
          </h2>
          <p className="text-[17px] leading-[28px] text-light-on-surface-variant mt-2">
            एक साथ कई स्किल्स सीखें और फीस में भारी बचत पाएँ।
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {COMBOS.map((combo) => (
            <article
              key={combo.id}
              className={`bg-white rounded-2xl p-6 flex flex-col justify-between gap-6 ${
                combo.highlighted
                  ? 'border-2 border-royal-blue shadow-md'
                  : 'border border-light-outline-variant shadow-sm'
              }`}
            >
              <div className="flex flex-col gap-4">
                <div>
                  {combo.badge && (
                    <span
                      className={`inline-block px-3 py-1 rounded-full font-bold text-xs mb-2 ${
                        combo.badgeTone === 'yellow'
                          ? 'bg-yellow text-navy'
                          : 'bg-light-primary-container text-navy'
                      }`}
                    >
                      {combo.badge}
                    </span>
                  )}
                  <h3 className="font-numeric font-bold text-[24px] leading-[34px] text-navy">
                    {combo.title}
                  </h3>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span
                      className={`font-numeric text-[28px] leading-[34px] font-bold tabular-nums ${
                        combo.highlighted ? 'text-royal-blue' : 'text-navy'
                      }`}
                    >
                      {combo.price}
                    </span>
                    <span className="font-numeric text-[18px] leading-[24px] font-semibold text-light-outline line-through tabular-nums">
                      {combo.originalPrice}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-light-outline-variant">
                  <p className="font-semibold text-xs text-royal-blue mb-2">शामिल कोर्स:</p>
                  <ul className="flex flex-col gap-2 text-[15px] text-navy">
                    {combo.courses.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-5 h-5 shrink-0 ${
                            combo.highlighted ? 'text-whatsapp' : 'text-royal-blue'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={`rounded-xl p-3 ${
                    combo.highlighted ? 'bg-warm-cream border border-amber' : 'bg-ice-blue'
                  }`}
                >
                  <p className="font-bold text-xs text-navy mb-1">फ्री बोनस:</p>
                  <p className="text-[15px] leading-[24px] text-light-on-surface-variant">
                    {combo.bonus}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <a
                  href={buildWhatsAppUrl(combo.whatsappText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-md font-bold text-[15px] transition-colors whitespace-nowrap ${
                    combo.highlighted
                      ? 'bg-yellow text-navy hover:bg-amber shadow-sm'
                      : 'bg-navy text-white hover:bg-royal-blue'
                  }`}
                >
                  <span>{combo.ctaLabel}</span>
                </a>
                <button
                  type="button"
                  onClick={() => onBookInForm(combo.bookingOptionValue)}
                  className="w-full py-2 px-3 rounded-md text-xs font-bold text-royal-blue hover:bg-ice-blue transition-colors whitespace-nowrap"
                >
                  डेमो फॉर्म में यह पैक चुनें →
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
