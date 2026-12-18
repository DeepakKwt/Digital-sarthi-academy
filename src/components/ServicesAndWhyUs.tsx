import {
  Award,
  Brain,
  Briefcase,
  Building2,
  Calendar,
  IndianRupee,
  Landmark,
  Mic,
  Monitor,
  MonitorCheck,
  Printer,
  Target,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import type { CourseCategory } from '../data/academyData';

interface ServicesAndWhyUsProps {
  onSelectCourseCategory: (category: CourseCategory) => void;
}

export function ServicesAndWhyUs({ onSelectCourseCategory }: ServicesAndWhyUsProps) {
  const quickServices: {
    id: string;
    hindiTitle: string;
    englishSub: string;
    href: string;
    filterCategory?: CourseCategory;
    bgTone: 'blue' | 'cream';
    icon: typeof Monitor;
    spanWideMobile?: boolean;
  }[] = [
    {
      id: 'courses',
      hindiTitle: 'कंप्यूटर कोर्सेस',
      englishSub: 'Computer Courses',
      href: '#courses',
      filterCategory: 'all',
      bgTone: 'blue',
      icon: Monitor,
    },
    {
      id: 'ai',
      hindiTitle: 'AI स्किल्स',
      englishSub: 'AI Skills',
      href: '#courses',
      filterCategory: 'ai-career',
      bgTone: 'cream',
      icon: Brain,
    },
    {
      id: 'spoken',
      hindiTitle: 'स्पोकन इंग्लिश',
      englishSub: 'Spoken English',
      href: '#courses',
      filterCategory: 'ai-career',
      bgTone: 'blue',
      icon: Mic,
    },
    {
      id: 'csc',
      hindiTitle: 'CSC सेवाएँ',
      englishSub: 'CSC Services',
      href: '#csc-cyber',
      bgTone: 'cream',
      icon: Landmark,
    },
    {
      id: 'cyber',
      hindiTitle: 'साइबर कैफ़े',
      englishSub: 'Cyber Café',
      href: '#csc-cyber',
      bgTone: 'blue',
      icon: Printer,
      spanWideMobile: true,
    },
  ];

  const promiseStrip = [
    {
      icon: Calendar,
      iconColor: 'text-royal-blue',
      text: '3 महीने में Computer Confidence',
    },
    {
      icon: Briefcase,
      iconColor: 'text-royal-blue',
      text: 'Office Job के लिए Practical Training',
    },
    {
      icon: Zap,
      iconColor: 'text-amber',
      text: 'AI सीखकर समय बचाइए और आगे बढ़िए',
    },
    {
      icon: Building2,
      iconColor: 'text-whatsapp',
      text: 'गाँव से ही Digital Career की शुरुआत',
    },
  ];

  const features = [
    {
      icon: Target,
      bgTone: 'blue' as const,
      title: '100% प्रैक्टिकल ट्रेनिंग',
      description: 'करते हुए सीखें, समझें और बनें एक्सपर्ट',
    },
    {
      icon: Users,
      bgTone: 'cream' as const,
      title: 'अनुभवी एवं Friendly शिक्षक',
      description: 'हर छात्र को व्यक्तिगत मार्गदर्शन',
    },
    {
      icon: MonitorCheck,
      bgTone: 'blue' as const,
      title: 'मॉडर्न कंप्यूटर लैब',
      description: 'लेटेस्ट सॉफ्टवेयर और हाई स्पीड इंटरनेट',
    },
    {
      icon: IndianRupee,
      bgTone: 'cream' as const,
      title: 'किफायती फीस व आसान किस्त सुविधा',
      description: 'गाँव के छात्रों के लिए',
    },
    {
      icon: Award,
      bgTone: 'blue' as const,
      title: 'सर्टिफिकेट कोर्स',
      description: 'करियर में आगे बढ़ने का मजबूत आधार',
    },
    {
      icon: TrendingUp,
      bgTone: 'cream' as const,
      title: 'कैरियर गाइडेंस',
      description: 'जॉब, सरकारी फॉर्म और इंटरव्यू तैयारी में मदद',
    },
  ];

  return (
    <>
      {/* 3. Quick Services Strip (5 Icon Cards) */}
      <section className="bg-white py-8 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {quickServices.map((svc) => {
            const Icon = svc.icon;
            return (
              <a
                key={svc.id}
                href={svc.href}
                onClick={() => {
                  if (svc.filterCategory) {
                    onSelectCourseCategory(svc.filterCategory);
                  }
                }}
                className={`${
                  svc.spanWideMobile ? 'col-span-2 sm:col-span-1 ' : ''
                }bg-ice-blue rounded-2xl border border-light-outline-variant p-4 hover:border-royal-blue transition-colors duration-150 flex flex-col items-center text-center gap-2`}
              >
                <div
                  className={`w-12 h-12 rounded-full ${
                    svc.bgTone === 'blue' ? 'bg-light-primary-container' : 'bg-warm-cream'
                  } text-navy flex items-center justify-center`}
                >
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-[18px] leading-[26px] font-semibold text-navy">
                    {svc.hindiTitle}
                  </h2>
                  <p className="font-numeric text-xs font-semibold text-light-on-surface-variant">
                    {svc.englishSub}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* 4. Value Highlights & "क्यों चुनें Digital Sarthi Academy?" */}
      <section className="bg-ice-blue py-14 px-4">
        <div className="max-w-7xl mx-auto flex flex-col gap-8">
          {/* 4-Card Top Promise Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {promiseStrip.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="bg-white rounded-2xl border border-light-outline-variant p-4 shadow-sm flex items-center gap-3"
                >
                  <Icon className={`w-6 h-6 ${item.iconColor} shrink-0`} aria-hidden="true" />
                  <p className="text-[17px] leading-[24px] font-semibold text-navy">{item.text}</p>
                </div>
              );
            })}
          </div>

          {/* Section Heading */}
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-[26px] leading-[36px] lg:text-[34px] lg:leading-[44px] font-bold text-navy text-balance">
              क्यों चुनें <span className="font-numeric">Digital Sarthi Academy?</span>
            </h2>
            <p className="text-[17px] leading-[28px] text-light-on-surface-variant mt-2">
              सीखें वही, जो नौकरी और करियर में सचमुच काम आए — हर छात्र पर पूरा ध्यान।
            </p>
          </div>

          {/* 6-Feature Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="bg-white rounded-2xl border border-light-outline-variant p-6 shadow-sm flex items-start gap-4"
                >
                  <div
                    className={`w-12 h-12 rounded-full ${
                      feat.bgTone === 'blue' ? 'bg-light-primary-container' : 'bg-warm-cream'
                    } text-navy flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-[20px] leading-[28px] font-bold text-navy">{feat.title}</h3>
                    <p className="text-[15px] leading-[24px] text-light-on-surface-variant mt-1">
                      {feat.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
