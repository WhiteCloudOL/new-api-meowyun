/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { api } from '@/lib/api'

import { JournalHome } from '../components/journal-home'

test.each([
  {
    label: 'uses the first configured address when several are enabled',
    enabled: true,
    urls: ['https://first.example/edge/v1/', 'https://second.example/v1'],
    expected: 'https://first.example/edge/v1',
  },
  {
    label: 'falls back to the server when the address list is empty',
    enabled: true,
    urls: [],
    expected: 'https://server.example/v1',
  },
  {
    label: 'falls back to the server when the API address panel is disabled',
    enabled: false,
    urls: ['https://first.example/v1'],
    expected: 'https://server.example/v1',
  },
])('$label', async ({ enabled, urls, expected }) => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        server_address: 'https://server.example',
        api_info_enabled: enabled,
        api_info: urls.map((url) => ({ url, route: '' })),
        HeaderNavModules: JSON.stringify({ pricing: { enabled: false } }),
      },
    },
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <JournalHome isAuthenticated={false} />,
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const view = render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>
  )

  try {
    expect(
      await screen.findByText(expected, { selector: 'code' })
    ).toBeVisible()
    expect(screen.getByText(`'${expected}/chat/completions'`)).toBeVisible()
  } finally {
    view.unmount()
    queryClient.clear()
    window.localStorage.clear()
  }
})
