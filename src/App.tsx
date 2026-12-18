import { useState } from 'react';
import { BookingAndFooter } from './components/BookingAndFooter';
import { CombosSection } from './components/CombosSection';
import { CoursesSection } from './components/CoursesSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider } from './components/FirebaseProvider';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ServicesAndWhyUs } from './components/ServicesAndWhyUs';
import { TimingsAndCscSection } from './components/TimingsAndCscSection';
import type { CourseCategory } from './data/academyData';

export default function App() {
  const [activeCategory, setActiveCategory] = useState<CourseCategory>('all');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');

  const scrollToBooking = () => {
    const el = document.getElementById('booking');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBookCourseInForm = (courseOptionValue: string) => {
    setSelectedCourse(courseOptionValue);
    scrollToBooking();
  };

  const handleSelectBatchFromCards = (batchValue: string) => {
    setSelectedBatch(batchValue);
    scrollToBooking();
  };

  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <div className="min-h-screen bg-white text-navy font-body">
          <Header />
          <main id="top">
            <HeroSection />
            <ServicesAndWhyUs onSelectCourseCategory={setActiveCategory} />
            <CoursesSection
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              onBookInForm={handleBookCourseInForm}
            />
            <CombosSection onBookInForm={handleBookCourseInForm} />
            <TimingsAndCscSection
              selectedBatch={selectedBatch}
              onSelectBatch={handleSelectBatchFromCards}
            />
            <BookingAndFooter
              selectedCourse={selectedCourse}
              onChangeCourse={setSelectedCourse}
              selectedBatch={selectedBatch}
              onChangeBatch={setSelectedBatch}
            />
          </main>
        </div>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
