import { useEffect, useLayoutEffect } from 'react';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'framer-motion';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Gallery from './Gallery';
import Generation from './Generation';
import Navbar from './components/Navbar';
import { discardOldDraft } from './collection';

function Page({ location, generating }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const direction = generating ? 1 : -1;

  // 等上一页淡出再回到顶部，避免在词典深处切换时先跳到页首。
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <motion.div
      inert={!present}
      initial={reduced ? false : { opacity: 0, x: direction * 22 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      exit={reduced ? undefined : {
        opacity: 0, x: direction * 12, transition: { duration: 0.14, ease: 'easeIn' }
      }}
    >
      <Routes location={location}>
        <Route path="/" element={<Gallery />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/generation" element={<Generation />} />
      </Routes>
    </motion.div>
  );
}

function Pages() {
  const location = useLocation();
  const generating = location.pathname.startsWith('/generation');
  useEffect(discardOldDraft, []);
  return (
    <>
      <Navbar generating={generating} />
      <main>
        <AnimatePresence initial={false} mode="wait">
          <Page key={generating ? 'generation' : 'gallery'} location={location} generating={generating} />
        </AnimatePresence>
      </main>
    </>
  );
}

export function App() {
  return <BrowserRouter><Pages /></BrowserRouter>;
}

export default App;
