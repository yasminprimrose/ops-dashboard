const fs = require('fs');
const { loadApp, APP_PATH } = require('./setup/loadApp');
const path = require('path');

const CSS_PATH = path.resolve(path.dirname(APP_PATH), 'style.css');
const root = () => document.documentElement;
const toggle = () => document.getElementById('theme-toggle');

beforeEach(() => {
  window.localStorage.clear();
  root().removeAttribute('data-theme');
  delete window.matchMedia;
  jest.restoreAllMocks();
});

describe('TODO-231 AC-1: toggle button', () => {
  test('theme-toggle exists in the header', async () => {
    await loadApp();
    expect(toggle()).not.toBeNull();
    expect(document.getElementById('app-header').contains(toggle())).toBe(true);
  });

  test('clicking switches dark to light and back', async () => {
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
    toggle().click();
    expect(root().getAttribute('data-theme')).toBe('light');
    toggle().click();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('the label names the theme you will get', async () => {
    await loadApp();
    expect(toggle().textContent).toMatch(/light/i);
    toggle().click();
    expect(toggle().textContent).toMatch(/dark/i);
  });
});

describe('TODO-231 AC-2: data-theme and CSS variables, no colours in JS', () => {
  test('data-theme sits on the html element', async () => {
    await loadApp();
    expect(['light', 'dark']).toContain(root().getAttribute('data-theme'));
  });

  test('style.css has no hex colour outside the two theme blocks', () => {
    const css = fs
      .readFileSync(CSS_PATH, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/:root\[data-theme="(light|dark)"\][^{]*\{[^}]*\}/g, '');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgba?\(|hsla?\(/);
  });

  test('both theme blocks exist', () => {
    const css = fs.readFileSync(CSS_PATH, 'utf8');
    expect(css).toMatch(/:root\[data-theme="light"\]/);
    expect(css).toMatch(/:root\[data-theme="dark"\]/);
  });

  test('app.js contains no colour literals', () => {
    const js = fs.readFileSync(APP_PATH, 'utf8');
    expect(js).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(js).not.toMatch(/rgba?\(|hsla?\(/);
  });
});

describe('TODO-231 AC-3: persistence', () => {
  test('the choice is written to localStorage', async () => {
    await loadApp();
    toggle().click();
    expect(window.localStorage.getItem('theme')).toBe('light');
    toggle().click();
    expect(window.localStorage.getItem('theme')).toBe('dark');
  });

  test('a stored light theme is restored on load', async () => {
    window.localStorage.setItem('theme', 'light');
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('light');
  });

  test('a stored dark theme is restored on load', async () => {
    window.localStorage.setItem('theme', 'dark');
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });
});

describe('TODO-231 AC-4: dark by default, OS setting ignored', () => {
  test('empty storage gives dark', async () => {
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('a light OS preference does not change the default', async () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: /light/.test(query),
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn()
    }));
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });
});

describe('edge cases the ticket leaves open', () => {
  test('an invalid stored value falls back to dark', async () => {
    window.localStorage.setItem('theme', 'purple');
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('unavailable localStorage does not break the app or the toggle', async () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
    expect(() => toggle().click()).not.toThrow();
    expect(root().getAttribute('data-theme')).toBe('light');
  });
});
