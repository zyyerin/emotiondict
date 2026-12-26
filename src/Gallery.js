import { useEffect, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import SortControls from './components/SortControls';
import EmotionPopup from './components/EmotionPopup';
import entries from './entries.json';
import { readCollection, removeFavorite } from './collection';
import './style/Gallery.css';

function WordCard({ entry, open }) {
  const { name, valence, complexity, granularity, intensity } = entry;
  return (
    <motion.button
      className="word-container" aria-label={name} aria-haspopup="dialog"
      onClick={() => open(entry.id)}
      style={{ '--ink': valence > 3 ? 'var(--primary-color)' : '#0000ff' }}
      layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ layout: { type: 'spring', stiffness: 150, damping: 20 }, opacity: { duration: 0.4 } }}
      whileHover="read" whileFocus="read"
    >
      {Array.from(name).map((char, index) => {
        const flipX = complexity === 3 || (index === 0 && complexity === 2);
        const flipY = complexity === 5 || (index === 0 && complexity === 4);
        const gray = Math.floor((1 - intensity / 5) * 204);
        return (
          <span key={index} className="character-cell">
            <motion.span className="character-text"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, scaleX: flipX ? -1 : 1, scaleY: flipY ? -1 : 1,
                color: 'rgb(' + [gray, gray, gray].join(',') + ')', filter: 'blur(' + (5 - granularity) + 'px)' }}
              transition={{ duration: 0.5, delay: index * 0.04 }}
              variants={{ read: { scaleX: 1, scaleY: 1, color: '#323232', filter: 'blur(0px)' } }}
            >{char}</motion.span>
            <span className="character-background" aria-hidden="true">
              <i className="background-line horizontal-line" />
              <i className="background-line vertical-line" />
              <i className="background-line diagonal-line diagonal-line-1" />
              <i className="background-line diagonal-line diagonal-line-2" />
            </span>
          </span>
        );
      })}
    </motion.button>
  );
}

export default function Gallery() {
  const [params, setParams] = useSearchParams();
  const [collection, setCollection] = useState(readCollection);
  const hasWords = collection.items.length > 0;
  const mine = hasWords && params.get('view') === 'mine';
  const [selectedId, select] = useState(null);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    const reload = () => setCollection(readCollection());
    window.addEventListener('storage', reload);
    return () => window.removeEventListener('storage', reload);
  }, []);

  useEffect(() => {
    if (!hasWords && params.get('view') === 'mine') {
      const next = new URLSearchParams(params);
      next.delete('view');
      setParams(next, { replace: true });
    }
  }, [hasWords, params, setParams]);

  const rows = mine ? [...collection.items] : [...collection.items, ...entries];
  const selected = rows.find(item => item.id === selectedId);
  function sort(field) {
    setSortOrder(field === sortBy && sortOrder === 'desc' ? 'asc' : 'desc');
    setSortBy(field);
  }
  const value = item => sortBy === 'createdAt' ? Date.parse(item.createdAt) : item[sortBy];
  rows.sort((a, b) => (value(a) - value(b)) * (sortOrder === 'desc' ? -1 : 1));

  function remove() {
    setCollection({ items: removeFavorite(selectedId) });
    select(null);
  }

  return (
    <>
      <section className="intro-section">
        <div className="intro-text">
          <p>如果把人类的情感世界比喻成一幅画，这幅画本身包含的内容和色彩可能有几百个图层这么丰富，但每个人能感受到的层次是不一样的。提高情绪的感知能力能够帮助我们逐步展开画布的图层。</p>
          <p>「未命名情绪词典」是一个能够探索和创造情绪词汇的动态词典。你可以在这里认识新的情绪，或为自己的感受造一个词，收藏到自己的词典里。</p>
          <div className="create-button">
            <Link to="/generation" className="btn-primary">生成我的情绪词汇 →</Link>
          </div>
        </div>
        <aside className="quote-box">
          <div className="quote-content">
            <p>人类从未停止寻找表达情感的词汇。我们总会需要更多。</p>
            <p className="english">Human beings have never sought to reduce the number of words needed to express our emotions. We have always needed more.</p>
            <p className="english quote-author">—— Tiffany Watt Smith</p>
          </div>
        </aside>
      </section>

      <div className="collection-tabs" role="group" aria-label="浏览范围">
        <button aria-pressed={!mine} onClick={() => setParams({})}>全部词条<sup>{entries.length + collection.items.length}</sup></button>
        {hasWords && (
          <button aria-pressed={mine} onClick={() => setParams({ view: 'mine' })}>我的词汇<sup>{collection.items.length}</sup></button>
        )}
      </div>
      {collection.error && <p className="collection-note" role="alert">{collection.error}</p>}
      <SortControls sortBy={sortBy} sortOrder={sortOrder} onSort={sort} />
      <LayoutGroup>
        <div className="characters-grid">
          <AnimatePresence>
            {rows.map(entry => <WordCard key={entry.id} entry={entry} open={select} />)}
          </AnimatePresence>
        </div>
      </LayoutGroup>
      {selected && <EmotionPopup emotion={selected} onClose={() => select(null)}
        onRemove={selected.id.startsWith('local-') ? remove : null} />}
      <footer className="footer-section"><p>2025 Unnamed Emotion Dictionary.</p></footer>
    </>
  );
}
