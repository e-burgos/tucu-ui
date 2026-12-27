import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MacOSTahoeLayout } from '../../components/layouts/macos-layout/macos-tahoe-layout';
import { findCurrentPageTitle } from '../../components/layouts/macos-layout/utils';
import { HorizontalNavMenu } from '../../components/layouts/menus/horizontal-nav-menu';
import {
  MenuItem,
  type IMenuItem,
} from '../../components/layouts/menus/menu-item';
import { StandaloneAppRoutesProvider } from '../../themes/router/components/standalone-app-routes-provider';

const menuItems: IMenuItem[] = [
  { type: 'section', name: 'Ventas', path: '/sales' },
  { name: 'Pedidos', path: '/sales/orders' },
  { type: 'section', name: 'Equipo', path: '/team' },
  { name: 'Usuarios', path: '/users' },
];

const at = (path: string, node: React.ReactNode) =>
  render(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>);

describe('menu sections', () => {
  it('render as separators and never as links in the Tahoe sidebar', () => {
    at(
      '/users',
      <MacOSTahoeLayout menuItems={menuItems}>
        <div />
      </MacOSTahoeLayout>
    );
    expect(screen.getByRole('separator', { name: 'Ventas' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Ventas' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Pedidos' })).toBeInTheDocument();
  });

  it('never become the page title', () => {
    expect(findCurrentPageTitle(menuItems, '/sales')).toBeNull();
    expect(findCurrentPageTitle(menuItems, '/sales/other')).toBeNull();
    expect(findCurrentPageTitle(menuItems, '/sales/orders')).toBe('Pedidos');
  });

  it('degrade to a separator in the shared MenuItem and hide on request', () => {
    const { container } = at('/', <MenuItem {...menuItems[0]} />);
    expect(screen.getByRole('separator', { name: 'Ventas' })).toBeVisible();
    expect(container.querySelector('a')).toBeNull();
    at('/', <MenuItem {...menuItems[2]} hide />);
    expect(screen.queryByRole('separator', { name: 'Equipo' })).toBeNull();
  });

  it('are skipped by horizontal navigation', () => {
    at('/', <HorizontalNavMenu menuItems={menuItems} />);
    expect(screen.queryByText('Ventas')).toBeNull();
    expect(screen.getByText('Pedidos')).toBeInTheDocument();
  });

  it('do not register a route', () => {
    at(
      '/sales',
      <StandaloneAppRoutesProvider
        isAuthenticated
        menuItems={[
          {
            type: 'section',
            name: 'Ventas',
            path: '/sales',
            component: <p>seccion</p>,
          },
          { name: 'Pedidos', path: '/orders', component: <p>pedidos</p> },
        ]}
      />
    );
    expect(screen.queryByText('seccion')).toBeNull();
  });
});
