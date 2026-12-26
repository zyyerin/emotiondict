import './LoadingAnimation.css';

export default function LoadingAnimation({ isVisible }) {
  if (!isVisible) return null;
  return (
    <div className="loading-container visible" aria-hidden="true">
      <div className="rain-animation">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="rain">
            <div className="drop" />
            <div className="waves"><div /><div /></div>
            <div className="particles"><div /><div /><div /><div /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
