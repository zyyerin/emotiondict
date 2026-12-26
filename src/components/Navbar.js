import { Link } from 'react-router-dom';
import './Navbar.css';

export default function Navbar({ generating }) {
  return (
    <header className="navbar">
      <div className="navbar-title">
        <h1>未命名情绪词典 <span className="navbar-subtitle">Unnamed Emotion Dictionary</span></h1>
      </div>
      <nav className="navbar-links">
        <Link to="/gallery" className="navbar-link" aria-current={!generating ? 'page' : undefined}>浏览词典</Link>
        <Link to="/generation" className="navbar-link" aria-current={generating ? 'page' : undefined}>生成新词</Link>
      </nav>
    </header>
  );
}
