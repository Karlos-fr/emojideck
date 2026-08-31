import { expect, test } from '@playwright/test';

const viewports = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

test('keeps a stable, overflow-free picker across target viewports', async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('.app-shell')).toBeVisible();
    await expect(page.locator('[data-emoji-button]').first()).toBeVisible();

    const layout = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll<HTMLElement>('[data-emoji-button]'));
      const dimensions = buttons.slice(0, 20).map((button) => {
        const rect = button.getBoundingClientRect();
        return `${rect.width}x${rect.height}`;
      });
      return {
        overflowX: document.body.scrollWidth > document.body.clientWidth,
        overflowY: document.body.scrollHeight > document.body.clientHeight,
        dimensions: [...new Set(dimensions)],
      };
    });

    expect(layout.overflowX).toBe(false);
    expect(layout.overflowY).toBe(false);
    expect(layout.dimensions).toHaveLength(1);
  }
});

test('keeps the responsive shell, navigation, and search usable at audit viewports', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();

  const mobileLayout = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>('.app-shell');
    const grid = document.querySelector<HTMLElement>('.emoji-grid');
    const batches = Array.from(document.querySelectorAll<HTMLElement>('.emoji-grid-batch'));
    const content = document.querySelector<HTMLElement>('.content-scroll');
    const shellRect = shell?.getBoundingClientRect();
    const gridColumns = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0;
    const batchColumns = batches.map(
      (batch) => getComputedStyle(batch).gridTemplateColumns.split(' ').length,
    );

    return {
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      overflowY: document.documentElement.scrollHeight > document.documentElement.clientHeight,
      shellInsets: shellRect
        ? {
            top: shellRect.top,
            right: window.innerWidth - shellRect.right,
            bottom: window.innerHeight - shellRect.bottom,
            left: shellRect.left,
          }
        : null,
      gridColumns,
      batchColumns,
      contentOverflowY: content ? getComputedStyle(content).overflowY : null,
      shellBorderRadius: shell ? getComputedStyle(shell).borderRadius : null,
      shellBoxShadow: shell ? getComputedStyle(shell).boxShadow : null,
    };
  });

  expect(mobileLayout.overflowX).toBe(false);
  expect(mobileLayout.overflowY).toBe(false);
  expect(mobileLayout.shellInsets).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  expect(mobileLayout.gridColumns).toBe(4);
  expect(mobileLayout.batchColumns.every((columns) => columns === 4)).toBe(true);
  expect(mobileLayout.contentOverflowY).toBe('scroll');
  expect(mobileLayout.shellBorderRadius).toBe('0px');
  expect(mobileLayout.shellBoxShadow).toBe('none');

  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();

  const compactTopbar = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>('.app-shell')?.getBoundingClientRect();
    const topbar = document.querySelector<HTMLElement>('.desktop-topbar')?.getBoundingClientRect();
    const search = document.querySelector<HTMLElement>('.desktop-topbar .search-field')?.getBoundingClientRect();

    return {
      pageOverflows: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      topbarFitsShell: !!shell && !!topbar && topbar.left >= shell.left && topbar.right <= shell.right,
      searchWidth: search?.width ?? 0,
    };
  });

  expect(compactTopbar.pageOverflows).toBe(false);
  expect(compactTopbar.topbarFitsShell).toBe(true);
  expect(compactTopbar.searchWidth).toBeGreaterThanOrEqual(200);
  await expect(page.locator('.search-field kbd')).toHaveCount(0);

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();

  const sidebarLayout = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>('.app-shell')?.getBoundingClientRect();
    const sidebar = document.querySelector<HTMLElement>('.desktop-sidebar');
    const buttons = Array.from(
      document.querySelectorAll<HTMLElement>('.desktop-sidebar [data-category-id], .desktop-sidebar [data-collection-id]'),
    );

    return {
      collectionIds: buttons
        .filter((button) => button.dataset.collectionId)
        .map((button) => button.dataset.collectionId)
        .sort(),
      allButtonsFit: !!shell && buttons.every((button) => {
        const rect = button.getBoundingClientRect();
        return rect.top >= shell.top && rect.bottom <= shell.bottom;
      }),
      sidebarOverflows: !!sidebar && sidebar.scrollHeight > sidebar.clientHeight,
      sidebarOverflowY: sidebar ? getComputedStyle(sidebar).overflowY : null,
    };
  });

  expect(sidebarLayout.collectionIds).toEqual(['favorites', 'recents']);
  expect(sidebarLayout.allButtonsFit).toBe(true);
  expect(sidebarLayout.sidebarOverflows).toBe(false);
  expect(sidebarLayout.sidebarOverflowY).not.toBe('scroll');

  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('/');
  const shortSidebar = await page.evaluate(() => {
    const sidebar = document.querySelector<HTMLElement>('.desktop-sidebar');
    if (!sidebar) {
      return null;
    }

    const before = sidebar.scrollTop;
    sidebar.scrollTop = sidebar.scrollHeight;
    return {
      overflows: sidebar.scrollHeight > sidebar.clientHeight,
      overflowY: getComputedStyle(sidebar).overflowY,
      scrollbarGutter: getComputedStyle(sidebar).scrollbarGutter,
      scrollMoved: sidebar.scrollTop > before,
    };
  });

  expect(shortSidebar).toEqual({
    overflows: true,
    overflowY: 'auto',
    scrollbarGutter: 'stable',
    scrollMoved: true,
  });
});

test('loads only the active locale and fetches another locale on selection', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('emojideck.language', 'fr'));
  const localeRequests: string[] = [];
  page.on('response', (response) => {
    if (/emojis\.[a-z]{2}\.json/.test(response.url())) {
      localeRequests.push(response.url());
    }
  });

  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();
  expect(localeRequests.some((url) => url.includes('emojis.fr.json'))).toBe(true);
  expect(localeRequests.some((url) => url.includes('emojis.en.json'))).toBe(false);

  await page.locator('[data-language-select="desktop"]').selectOption('de');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  expect(localeRequests.some((url) => url.includes('emojis.de.json'))).toBe(true);
});

test('renders large categories progressively and completes them for keyboard End', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();
  const initialCount = await page.evaluate(() => {
    document
      .querySelector<HTMLButtonElement>('.desktop-sidebar [data-category-id="people"]')
      ?.click();
    return document.querySelectorAll('[data-emoji-button]').length;
  });

  expect(initialCount).toBeGreaterThan(0);
  expect(initialCount).toBeLessThan(388);
  const firstEmoji = page.locator('[data-emoji-button]').first();
  await firstEmoji.focus();
  await firstEmoji.press('End');

  await expect(page.locator('[data-emoji-button]')).toHaveCount(388);
  await expect(page.locator('[data-emoji-button]').last()).toBeFocused();
});

test('uses only same-origin runtime resources', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();
  const origins = await page.evaluate(() =>
    [...new Set(performance.getEntriesByType('resource').map((entry) => new URL(entry.name).origin))],
  );

  expect(origins).toEqual(['http://127.0.0.1:4173']);
});

test('keeps preference controls inside the shell in light and dark themes', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('.app-shell')).toBeVisible();
    const location = viewport.width < 900 ? 'mobile' : 'desktop';
    if (location === 'mobile') {
      await page.locator('.mobile-menu-button').click();
    }

    for (const theme of ['dark', 'light']) {
      await page.locator(`[data-theme-select="${location}"]`).selectOption(theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const controlsFit = await page.evaluate((selector) => {
        const shell = document.querySelector('.app-shell')?.getBoundingClientRect();
        const control = document.querySelector(selector)?.getBoundingClientRect();
        return !!shell && !!control && control.left >= shell.left && control.right <= shell.right;
      }, `[data-theme-select="${location}"]`);
      expect(controlsFit).toBe(true);
    }
  }
});

test('keeps mobile actions discreet and settings overlaid', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.app-shell')).toBeVisible();

  const content = page.locator('.content-scroll');
  const contentBefore = await content.boundingBox();
  const menuButton = page.locator('.mobile-menu-button');
  await menuButton.click();
  await expect(page.locator('[data-mobile-menu]')).toBeVisible();
  expect(await content.boundingBox()).toEqual(contentBefore);

  const mobileStyles = await page.evaluate(() => {
    const categories = document.querySelector<HTMLElement>('.mobile-category-bar');
    const favorite = document.querySelector<HTMLElement>('.favorite-toggle');
    const menu = document.querySelector<HTMLElement>('[data-mobile-menu]');
    return {
      categoryScrollbar: categories ? getComputedStyle(categories).scrollbarWidth : null,
      favoriteOpacity: favorite ? getComputedStyle(favorite).opacity : null,
      menuPosition: menu ? getComputedStyle(menu).position : null,
    };
  });

  expect(mobileStyles.categoryScrollbar).toBe('none');
  expect(mobileStyles.favoriteOpacity).toBe('0');
  expect(mobileStyles.menuPosition).toBe('absolute');

  await page.keyboard.press('Escape');
  await expect(page.locator('[data-mobile-menu]')).toBeHidden();
  await expect(menuButton).toBeFocused();

  await page.locator('.mobile-search input').fill('zzzz-no-result');
  await expect(page.locator('[data-empty-state]')).toBeVisible();
  await expect(page.locator('[data-search-summary]')).toHaveCount(0);
});

test('uses local artwork for recent unsupported emoji glyphs', async ({ page }) => {
  await page.goto('/');
  const recentEmoji = page.locator(
    '[data-emoji-button][data-emoji-id="face-with-bags-under-eyes"]',
  );
  await expect(recentEmoji).toBeVisible();
  await expect(recentEmoji.locator('img.emoji-fallback-image')).toHaveAttribute(
    'src',
    /emoji-fallbacks\/emoji_u1fae9\.svg$/,
  );
});
