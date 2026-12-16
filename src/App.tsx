import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer, Header, LanguageTools, ReportModal, ToastHost } from './components/Layout';
import Abbreviations from './pages/Abbreviations';
import DesignSystem from './pages/DesignSystem';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import Reports from './pages/Reports';
import ResultDetail from './pages/ResultDetail';
import SearchPage from './pages/SearchPage';
import { About, Topics } from './pages/Simple';
import Demo from './pages/Demo';
import ScenarioGuide from './components/ScenarioGuide';
import HelpPanel from './components/HelpPanel';
import Onboarding from './components/Onboarding';
import { useLang } from './lib/i18n';

// The WebGIS (MapLibre + three.js) loads only when it is opened.
const MapView = lazy(() => import('./map/MapView'));

export default function App() {
  const loc = useLocation();
  const { t } = useLang();
  useEffect(() => {
    if (loc.pathname !== '/map') window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [loc.pathname, loc.search]);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only">
        {t('Skip to content')}
      </a>
      <Header />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          id="main"
          key={loc.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/result/:id" element={<ResultDetail />} />
            <Route path="/abbreviations" element={<Abbreviations />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/about" element={<About />} />
            <Route path="/design-system" element={<DesignSystem />} />
            <Route
              path="/map"
              element={
                <Suspense fallback={<div className="gis gis--fallback" aria-busy="true" />}>
                  <MapView />
                </Suspense>
              }
            />
            <Route path="/demo" element={<Demo />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <LanguageTools />
      <ReportModal />
      <ScenarioGuide />
      <HelpPanel />
      <ToastHost />
      <Onboarding />
    </MotionConfig>
  );
}
