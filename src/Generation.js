import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingAnimation from './components/LoadingAnimation';
import { addFavorite } from './collection';
import './style/Generation.css';

const steps = ['描述你的情绪场景', '生成情绪词汇', '选择情绪词汇'];

export default function Generation() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [saveScene, setSaveScene] = useState(false);
  const pending = useRef(null);
  const navigate = useNavigate();
  const step = loading ? 1 : result ? 2 : 0;
  const length = Array.from(text).length;

  useEffect(() => () => pending.current?.abort(), []);

  function edit() {
    setResult(null);
    setError('');
    setSelected(null);
    setSaveScene(false);
  }

  async function generate() {
    if (pending.current || !text.trim() || length > 200) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 29_000);
    pending.current = controller;
    setLoading(true);
    setError('');
    try {
      // 拼音数据只在生成新词时加载，让两个页面可直接切换。
      const request = fetch('/api/generate-emotion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
        signal: controller.signal
      });
      const [response, { pinyin }] = await Promise.all([request, import('pinyin-pro')]);
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.choices?.length !== 3) {
        setError(data?.error || '生成服务暂时不可用，请稍后重试。');
        return;
      }
      const choices = data.choices.map(choice => ({
        ...choice, syllables: pinyin(choice.name, { toneType: 'symbol', type: 'array' })
      }));
      setResult({ ...data, choices });
      setSelected(null);
      setSaveScene(false);
    } catch {
      const timedOut = controller.signal.aborted;
      controller.abort();
      setError(timedOut ? '生成超时，请重试。' : '网络连接失败，请检查网络后重试。');
    } finally {
      clearTimeout(timer);
      pending.current = null;
      setLoading(false);
    }
  }

  function save() {
    const choice = result.choices[selected];
    try {
      addFavorite({ ...result, ...choice, pinyin: choice.syllables.join(','), scene: saveScene ? text : undefined });
      navigate('/gallery?view=mine', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="generation-container">
      <div className="generation-content">
        <div className="steps">
          {steps.map((title, i) => (
            <div key={title} className={'step' + (step >= i ? ' active' : '')} aria-current={step === i ? 'step' : undefined}>
              <div className="step-number english">Step {i + 1}</div>
              <div className="step-title">{title}</div>
            </div>
          ))}
        </div>

        <div className="input-container">
          {step !== 2 ? (
            <>
              <div className="input-box">
                <LoadingAnimation isVisible={loading} />
                <textarea
                  aria-label="描述你的情绪场景" aria-describedby="input-hint"
                  placeholder={'说说你此刻的心情。\n发生了什么？你有什么感受？'}
                  className="emotion-input" value={text} readOnly={loading} autoComplete="off"
                  onChange={event => {
                    setText(Array.from(event.target.value).slice(0, 200).join(''));
                    setError('');
                  }}
                />
                <div className="character-count">{length}/200 字</div>
              </div>
              <p className="privacy" id="input-hint">点击生成后，输入将发送给智谱 AI 进行处理，请避免输入姓名等个人信息。</p>
              {error && <p role="alert">{error}</p>}
              <button className="next-button btn-primary" onClick={generate} disabled={loading || !text.trim()}>
                {loading ? '生成中…' : error ? '重新尝试 →' : '生成我的情绪词汇 →'}
              </button>
            </>
          ) : (
            <div className="result-container">
              <p className="scene">「{text}」</p>
              <div className="api-responses" role="group" aria-label="选择一个情绪词汇">
                {result.choices.map(({ name, explain, syllables }, index) => (
                    <button type="button" key={name} aria-pressed={selected === index} aria-label={name + '，' + explain}
                      className="api-response" onClick={() => setSelected(index)}>
                      <span className="response-content">
                        {Array.from(name).map((char, i) => (
                          <span key={i} className="character-grid">
                            <span className="pinyin">{syllables[i]}</span>
                            <span>{char}</span>
                            <i className="diagonal-1" /><i className="diagonal-2" />
                          </span>
                        ))}
                      </span>
                      <span className="explanation-text">{explain}</span>
                      <span className="circle-selector" aria-hidden="true">{selected === index ? '✓' : '○'}</span>
                    </button>
                ))}
              </div>
              <div className="save-settings">
                <label><input type="checkbox" checked={saveScene} onChange={event => setSaveScene(event.target.checked)} />同时保存我的情绪场景</label>
                <p className="privacy">收藏仅保存在当前浏览器，清除网站数据后将无法恢复。</p>
              </div>
              {error && <p role="alert">{error}</p>}
              <div className="button-group">
                <button className="btn-secondary" onClick={edit}>← 修改输入</button>
                <button className="btn-secondary" onClick={generate}>↻ 重新生成</button>
                <button className="btn-primary" onClick={save} disabled={selected === null}>收藏到我的词典 →</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
