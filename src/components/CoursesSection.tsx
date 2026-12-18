import { Gift, MessageCircle } from 'lucide-react';
import {
  COURSES,
  COURSE_CATEGORIES,
  buildWhatsAppUrl,
  type CourseCategory,
} from '../data/academyData';

interface CoursesSectionProps {
  activeCategory: CourseCategory;
  onSelectCategory: (category: CourseCategory) => void;
  onBookInForm: (courseOptionValue: string) => void;
}

export function CoursesSection({
  activeCategory,
  onSelectCategory,
  onBookInForm,
}: CoursesSectionProps) {
  const visibleCourses =
    activeCategory === 'all'
      ? COURSES
      : COURSES.filter((course) => course.category === activeCategory);

  return (
    <section id="courses" className="bg-white py-14 px-4">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-[26px] leading-[36px] lg:text-[34px] lg:leading-[44px] font-bold text-navy text-balance">
            हमारे कोर्स एवं फीस विवरण
          </h2>
          <p className="text-[17px] leading-[28px] text-light-on-surface-variant mt-2">
            अपनी ज़रूरत और लक्ष्य के अनुसार सही कोर्स चुनें — आसान मासिक किस्तों के साथ।
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex justify-center">
          <div
            role="tablist"
            aria-label="कोर्स श्रेणियाँ"
            className="flex flex-wrap justify-center gap-2"
          >
            {COURSE_CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`px-6 py-2.5 rounded-full font-bold text-[15px] transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-royal-blue text-white'
                      : 'bg-ice-blue text-navy border border-light-outline-variant hover:bg-light-primary-container'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Course Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCourses.map((course) => {
            const borderClass =
              course.borderTone === 'royal-blue'
                ? 'border-2 border-royal-blue'
                : course.borderTone === 'amber'
                ? 'border-2 border-amber'
                : 'border border-light-outline-variant';

            const badgeClass =
              course.badgeTone === 'yellow'
                ? 'bg-yellow text-navy'
                : course.badgeTone === 'amber'
                ? 'bg-amber text-navy'
                : 'bg-light-primary-container text-navy';

            return (
              <article
                key={course.id}
                className={`bg-white rounded-2xl ${borderClass} p-6 shadow-sm flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-xs text-royal-blue">{course.duration}</span>
                    {course.badge && (
                      <span
                        className={`px-3 py-1 rounded-full font-bold text-xs whitespace-nowrap ${badgeClass}`}
                      >
                        {course.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="font-numeric font-bold text-[20px] leading-[28px] text-navy">
                    {course.title}{' '}
                    {course.hindiSubtitle && (
                      <span className="font-body font-bold">{course.hindiSubtitle}</span>
                    )}
                  </h3>
                  <p className="text-[15px] leading-[24px] text-light-on-surface-variant mt-1">
                    {course.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-numeric text-[28px] leading-[34px] font-bold text-navy tabular-nums">
                        {course.price}
                      </span>
                      {course.originalPrice && (
                        <span className="font-numeric text-[15px] text-light-outline line-through tabular-nums">
                          {course.originalPrice}
                        </span>
                      )}
                    </div>
                    <span className="text-[15px] text-light-on-surface-variant">
                      {course.installmentLabel}{' '}
                      <strong className="font-numeric text-navy tabular-nums">
                        {course.installmentValue}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <a
                      href={buildWhatsAppUrl(course.whatsappText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-whatsapp text-white font-bold text-[15px] hover:opacity-95 transition-opacity whitespace-nowrap"
                    >
                      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp पर बुक करें</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onBookInForm(course.bookingOptionValue)}
                      className="w-full py-2 px-3 rounded-md text-xs font-bold text-royal-blue hover:bg-ice-blue transition-colors whitespace-nowrap"
                    >
                      डेमो फॉर्म में यह कोर्स चुनें →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Highlighted Special Offer Banner */}
        <div className="bg-warm-cream border border-amber rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-yellow text-navy flex items-center justify-center shrink-0">
              <Gift className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-[18px] leading-[26px] font-semibold text-navy">
              विशेष ऑफर: पहले 20 छात्रों के लिए रजिस्ट्रेशन फीस FREE! साथ में PDF Study Material
              और Certificate बिल्कुल मुफ्त।
            </p>
          </div>
          <a
            href="#booking"
            className="shrink-0 inline-flex items-center justify-center px-6 py-3 rounded-md bg-navy text-white font-bold text-[15px] hover:bg-royal-blue transition-colors whitespace-nowrap"
          >
            सीट पक्की करें
          </a>
        </div>
      </div>
    </section>
  );
}
