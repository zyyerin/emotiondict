import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Wordcloud from './Wordcloud';
import './EmotionPopup.css';
import granularity from '../assets/icons/granularity.svg';
import potency from '../assets/icons/potency.svg';
import intensity from '../assets/icons/intensity.svg';
import complexity from '../assets/icons/complexity.svg';

export default function EmotionPopup({ emotion, onClose, onRemove }) {
  const dialog = useRef(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  const metrics = [
    ['粒度', granularity, emotion.granularity],
    ['效价', potency, emotion.valence > 3 ? '积极' : emotion.valence === 3 ? '中性' : '消极'],
    ['强度', intensity, emotion.intensity],
    ['复杂度', complexity, emotion.complexity]
  ];

  return (
    <dialog ref={dialog} className="emotion-popup-content" aria-labelledby="word-title"
      onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      style={{ borderColor: emotion.valence > 3 ? 'var(--primary-color)' : '#0000ff' }}>
      <button className="popup-close-button" aria-label="关闭" onClick={onClose}>×</button>
      <motion.div className="popup-container" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="popup-left">
          <div className="emotion-header">
            <div className="emotion-pinyin english">{emotion.pinyin.replace(/,/g, ' ')}</div>
            <div className="emotion-name" id="word-title">{emotion.name}</div>
          </div>
          <div className="emotion-story">
            {emotion.scene && <p className="story-scene">{emotion.scene}</p>}
            {emotion.explain && <><h4>创作释义</h4><p>{emotion.explain}</p></>}
            <h4>情绪维度</h4>
            <div className="emotion-analysis">
              {metrics.map(([label, icon, score]) => (
                <div className="analysis-item" key={label}>
                  <img className="analysis-icon" src={icon} alt="" />
                  <span className="analysis-label">{label}</span>
                  <span className="analysis-value">{score}</span>
                </div>
              ))}
            </div>
          </div>
          {onRemove && (
            <div className="remove-controls">
              {confirm ? (
                <>
                  <p>确定从本机删除这个收藏吗？</p>
                  <button onClick={() => setConfirm(false)}>取消</button>
                  <button onClick={() => {
                    try { onRemove(); } catch (err) { setError(err.message); }
                  }}>确认删除</button>
                </>
              ) : <button onClick={() => setConfirm(true)}>删除收藏</button>}
              {error && <p role="alert">{error}</p>}
            </div>
          )}
        </div>
        <div className="popup-right"><Wordcloud words={emotion.wordcloud} potency={emotion.valence} /></div>
      </motion.div>
    </dialog>
  );
}
