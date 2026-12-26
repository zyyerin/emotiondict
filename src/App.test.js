import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import entries from './entries.json';
import { addFavorite, readCollection, removeFavorite } from './collection';

beforeEach(() => {
  window.scrollTo = jest.fn();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

test('the landing page has 25 public entries and five sort controls without fetching the API', () => {
  localStorage.setItem('generationState', 'old draft');
  const { container } = render(<App />);
  expect(localStorage.getItem('generationState')).toBeNull();
  expect(container.querySelectorAll('.word-container')).toHaveLength(25);
  expect(container.querySelectorAll('.sort-button')).toHaveLength(5);
  expect(entries.filter(item => item.explain)).toHaveLength(4);
  expect(screen.queryByText('我的词汇')).not.toBeInTheDocument();
});

test('personal words appear only while a saved word exists', () => {
  window.history.replaceState(null, '', '/gallery?view=mine');
  render(<App />);
  const all = screen.getByRole('button', { name: /全部词条/ });
  expect(all).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByText('我的词汇')).not.toBeInTheDocument();
  addFavorite(entries.find(item => item.explain));
  fireEvent(window, new Event('storage'));
  const mine = screen.getByRole('button', { name: /我的词汇/ });
  fireEvent.click(mine);
  expect(mine).toHaveAttribute('aria-pressed', 'true');
  removeFavorite(readCollection().items[0].id);
  fireEvent(window, new Event('storage'));
  expect(mine).not.toBeInTheDocument();
  expect(all).toHaveAttribute('aria-pressed', 'true');
  expect(window.location.search).toBe('');
});

test('collection only stores an explicitly supplied scene and permits removal', () => {
  const {scene, ...entry} = entries.find(item => item.explain);
  addFavorite({...entry, text: 'draft', choices: ['not saved']});
  const first = readCollection().items[0];
  expect(first).not.toHaveProperty('scene');
  expect(first).not.toHaveProperty('text');
  expect(first).not.toHaveProperty('choices');
  addFavorite({...entry, scene});
  expect(readCollection().items[0].scene).toBe(scene);
  removeFavorite(first.id);
  expect(readCollection().items).toHaveLength(1);
});

test('unavailable storage keeps public entries visible and reports a save failure', () => {
  const getter = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw Error(); });
  try {
    const { container } = render(<App />);
    expect(container.querySelectorAll('.word-container')).toHaveLength(25);
    expect(screen.getByRole('alert')).toHaveTextContent('无法读取');
    expect(() => addFavorite(entries[0])).toThrow(/无法读取/);
  } finally {
    getter.mockRestore();
  }
});
