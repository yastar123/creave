import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CmsMediaField } from '@/components/cms-admin/media-field';

const assets = [
  {
    url: '/uploads/brand.png',
    name: 'brand.png',
    mimeType: 'image/png',
    size: 1024,
    uploadedAt: '2026-10-26T00:00:00.000Z',
  },
  {
    url: '/uploads/showreel.mp4',
    name: 'showreel.mp4',
    mimeType: 'video/mp4',
    size: 2048,
    uploadedAt: '2026-10-26T00:00:00.000Z',
  },
];

function response(payload: unknown) {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: async () => payload,
  } as Response);
}

function setupField(kind: 'image' | 'video', onChange = vi.fn(), value = '') {
  const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => (init?.method === 'POST' ? response({ asset: assets[kind === 'image' ? 0 : 1] }) : response({ assets })));
  vi.stubGlobal('fetch', fetchMock);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <CmsMediaField kind={kind} label={`${kind} value`} onChange={onChange} value={value} />
    </QueryClientProvider>,
  );
  return { container, fetchMock, onChange };
}

describe('CMS media fields', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('filters the media library by field type and selects a video', async () => {
    const { onChange } = setupField('video');
    fireEvent.click(screen.getByRole('button', { name: 'Browse media' }));

    const dialog = await screen.findByRole('dialog', { name: 'Choose video value' });
    expect(await screen.findByRole('button', { name: /^showreel\.mp4$/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^brand\.png$/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^showreel\.mp4$/ }));

    expect(onChange).toHaveBeenCalledWith('/uploads/showreel.mp4');
    expect(dialog).not.toBeInTheDocument();
  });

  it('closes the media library with Escape', async () => {
    setupField('image');
    fireEvent.click(screen.getByRole('button', { name: 'Browse media' }));

    expect(await screen.findByRole('dialog', { name: 'Choose image value' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('uploads a device file and returns its reusable URL', async () => {
    const { fetchMock, onChange } = setupField('image');
    const file = new File(['image bytes'], 'brand.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Choose image value from your device'), {
      target: { files: [file] },
    });

    await waitFor(() => expect(onChange).toHaveBeenCalledWith('/uploads/brand.png'));
    expect(fetchMock).toHaveBeenCalledWith('/api/cms/admin/media', expect.objectContaining({ method: 'POST', credentials: 'include' }));
  });

  it('reports a broken saved image URL in the CMS editor', () => {
    const { container } = setupField('image', vi.fn(), '/uploads/missing-logo.png');

    fireEvent.error(container.querySelector('.ca-media-current img')!);

    expect(screen.getByRole('alert')).toHaveTextContent('This image could not be loaded. Choose a valid upload or URL.');
  });

  it('requires an explicit second confirmation to delete media still used by CMS content', async () => {
    const id = '550e8400-e29b-41d4-a716-446655440003.png';
    const deletableAsset = { ...assets[0]!, name: id, url: `/uploads/${id}` };
    let remainingAssets = [deletableAsset];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://localhost');
      if (init?.method === 'DELETE') {
        if (!url.searchParams.has('confirm')) {
          return Promise.resolve({
            ok: false,
            status: 409,
            json: async () => ({
              error: 'This file is still used by CMS content or built-in defaults.',
              usages: ['CMS collection services[1].image'],
            }),
          } as Response);
        }
        remainingAssets = remainingAssets.filter((asset) => asset.name !== id);
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ deleted: true }) } as Response);
      }
      return response({ assets: remainingAssets });
    });
    vi.stubGlobal('fetch', fetchMock);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <CmsMediaField kind="image" label="Image" onChange={vi.fn()} value="" />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Browse media' }));
    await screen.findByRole('dialog', { name: 'Choose Image' });
    fireEvent.click(await screen.findByRole('button', { name: `Delete ${id}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete file' }));

    expect(await screen.findByText('CMS collection services[1].image')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Delete anyway' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/cms/admin/media/${id}?confirm=used`,
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
    expect(await screen.findByRole('status')).toHaveTextContent(`${id} deleted.`);
  });
});
