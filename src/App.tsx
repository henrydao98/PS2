import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect } from 'react';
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

export default function App() {
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [loc.pathname, loc.search]);

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only">
        Skip to content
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
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <LanguageTools />
      <ReportModal />
      <ToastHost />
    </MotionConfig>
  );
}
