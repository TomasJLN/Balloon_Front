// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { TokenContext } from '../../contexts/TokenContext';
import { UserContext } from '../../contexts/UserContext';
import Booking from './Booking';

vi.mock('../../components/Mapa', () => ({ default: () => null }));
vi.mock('../../components/carouselSimilar/CarouselSimilar', () => ({
  CarouselSimilar: () => null,
}));

const experience = {
  id: 79,
  idCategory: 1,
  title: 'Senderismo en Montserrat',
  price: '65.00',
  location: 'Barcelona',
  coords: '41.6,1.8',
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: '2099-12-31T00:00:00.000Z',
  totalPlaces: 10,
};

const mockApi = ({ found = true, occupied = 0 } = {}) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) => {
      let body = { status: 'ok', data: [] };
      if (url.includes('/experience/79')) {
        body = found
          ? { status: 'ok', data: experience }
          : { status: 'error', message: 'No existe la experiencia' };
      } else if (url.includes('/filters/occupied') && occupied) {
        body = { status: 'ok', data: [{ occupied: String(occupied) }] };
      }
      return { json: async () => body };
    }),
  );
};

const renderBooking = () =>
  render(
    <TokenContext.Provider value={['token', vi.fn()]}>
      <UserContext.Provider value={[{ role: 'user' }]}>
        <MemoryRouter initialEntries={['/booking/79']}>
          <Routes>
            <Route path="/booking/:id" element={<Booking />} />
          </Routes>
        </MemoryRouter>
      </UserContext.Provider>
    </TokenContext.Provider>,
  );

const reserveButton = () => screen.getByRole('button', { name: 'Simular reserva' });
const payMethod = () => screen.getByRole('combobox');

describe('Simular reserva', () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  test('explica por qué el botón está desactivado y lo activa al elegir el pago', async () => {
    mockApi();
    renderBooking();
    await screen.findByText(experience.title);

    expect(reserveButton().disabled).toBe(true);
    expect(screen.getByText('Elige un método de pago para continuar.')).toBeTruthy();

    fireEvent.change(payMethod(), { target: { value: 'bizum' } });

    expect(reserveButton().disabled).toBe(false);
    expect(screen.queryByText('Elige un método de pago para continuar.')).toBeNull();
  });

  test('vuelve a desactivarse si se quita el método de pago', async () => {
    mockApi();
    renderBooking();
    await screen.findByText(experience.title);

    fireEvent.change(payMethod(), { target: { value: 'bizum' } });
    fireEvent.change(payMethod(), { target: { value: '' } });

    expect(reserveButton().disabled).toBe(true);
  });

  test('se activa al bajar los tickets hasta las plazas libres', async () => {
    sessionStorage.setItem('nTickets', '3');
    mockApi({ occupied: 8 });
    renderBooking();
    await screen.findByText(experience.title);

    fireEvent.change(payMethod(), { target: { value: 'bizum' } });
    expect(reserveButton().disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '-' }));
    await waitFor(() => expect(reserveButton().disabled).toBe(false));
  });

  test('conserva fecha, tickets y pago al salir al acceso demo y volver', async () => {
    mockApi();
    renderBooking();
    await screen.findByText(experience.title);
    fireEvent.change(payMethod(), { target: { value: 'paypal' } });
    fireEvent.click(screen.getByRole('button', { name: '+' }));
    const date = document.querySelector('#select-date input').value;

    cleanup();
    renderBooking();
    await screen.findByText(experience.title);

    expect(payMethod().value).toBe('paypal');
    expect(screen.getByDisplayValue('2')).toBeTruthy();
    await waitFor(() =>
      expect(document.querySelector('#select-date input').value).toBe(date),
    );
    expect(reserveButton().disabled).toBe(false);
  });

  test('tras confirmar la reserva no arrastra el método de pago', async () => {
    mockApi();
    renderBooking();
    await screen.findByText(experience.title);
    fireEvent.change(payMethod(), { target: { value: 'paypal' } });
    fireEvent.click(reserveButton());
    fireEvent.click(await screen.findByText('Confirmar simulación'));

    expect(sessionStorage.getItem('payMethod')).toBeNull();
    expect(JSON.parse(sessionStorage.getItem('balloon-demo-bookings'))).toHaveLength(1);
  });

  test('avisa si la experiencia no existe', async () => {
    mockApi({ found: false });
    renderBooking();

    expect(await screen.findByText('Esta experiencia no está disponible')).toBeTruthy();
    expect(screen.queryByText(/undefined|NaN/)).toBeNull();
  });
});
