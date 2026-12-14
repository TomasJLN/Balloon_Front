// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  afterEach(cleanup);

  test('muestra el icono si el usuario no tiene foto', () => {
    const usuario = { name: 'María', email: 'maria.lopez@demo.com', avatar: null };
    const { container } = render(<Avatar usuario={usuario} setUserMenu={vi.fn()} />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg.user-avatar')).toBeTruthy();
  });

  test('muestra la foto si la tiene', () => {
    const usuario = { name: 'María', email: 'maria.lopez@demo.com', avatar: 'foto.jpg' };
    render(<Avatar usuario={usuario} setUserMenu={vi.fn()} />);
    expect(screen.getByRole('img').getAttribute('src')).toMatch(/\/uploads\/foto\.jpg$/);
  });
});
