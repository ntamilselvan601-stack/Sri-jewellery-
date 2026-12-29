import {
  Order,
  OrderInput,
  Product,
  ProductInput,
  SheetSchema,
  SheetTabMeta,
  SpreadsheetConfig,
} from '../types';

export const DEFAULT_PRODUCT_HEADERS = [
  'ProductID',
  'ProductName',
  'Category',
  'Price',
  'StockQuantity',
  'Description',
  'ImageURL',
  'CoveringType',
];

export const DEFAULT_ORDER_HEADERS = [
  'OrderID',
  'CustomerName',
  'Phone',
  'Items',
  'TotalAmount',
  'OrderStatus',
  'OrderDate',
  'Address',
];

export class WorkspaceApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
  }
}

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function escapeSheetTitle(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

function columnIndexToLetter(indexZeroBased: number): string {
  let n = indexZeroBased + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function parseNumeric(value: string | undefined): number {
  if (!value) return 0;
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function normalizeDisplayImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9-_]+)/);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w1000`;
  }
  const driveIdMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9-_]+)/);
  if (driveIdMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w1000`;
  }
  return trimmed;
}

async function authorizedFetch(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error?.message) {
        message = data.error.message;
      }
    } catch {
      // Fallback to status text.
      if (res.statusText) message = res.statusText;
    }
    throw new WorkspaceApiError(message, res.status);
  }
  return res;
}

export async function fetchSpreadsheetMetadata(
  spreadsheetId: string,
  token: string
): Promise<{ title: string; tabs: SheetTabMeta[] }> {
  const url = `${SHEETS_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets(properties(sheetId,title))`;
  const res = await authorizedFetch(url, token);
  const data = await res.json();
  const tabs: SheetTabMeta[] = (data.sheets ?? []).map(
    (s: { properties: { sheetId: number; title: string } }) => ({
      sheetId: s.properties.sheetId,
      title: s.properties.title,
    })
  );
  return {
    title: data.properties?.title || 'Google Sheet',
    tabs,
  };
}

export function detectStoreTabs(tabs: SheetTabMeta[]): {
  productsSheetTitle: string;
  ordersSheetTitle: string;
} {
  const findTab = (candidates: string[]) =>
    tabs.find((t) => candidates.includes(normalizeKey(t.title)))?.title;

  const productsSheetTitle =
    findTab(['products', 'product', 'catalog', 'inventory', 'items']) || '';
  const ordersSheetTitle =
    findTab(['orders', 'order', 'sales', 'transactions']) || '';

  return { productsSheetTitle, ordersSheetTitle };
}

export async function createStoreSpreadsheet(
  token: string,
  title = 'Sri Covering Jewelry — Store Database'
): Promise<SpreadsheetConfig> {
  const createBody = {
    properties: { title },
    sheets: [
      {
        properties: {
          title: 'Products',
          gridProperties: { frozenRowCount: 1 },
        },
      },
      {
        properties: {
          title: 'Orders',
          gridProperties: { frozenRowCount: 1 },
        },
      },
    ],
  };

  const res = await authorizedFetch(SHEETS_BASE, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(createBody),
  });
  const created = await res.json();
  const spreadsheetId: string = created.spreadsheetId;
  const tabs: SheetTabMeta[] = (created.sheets ?? []).map(
    (s: { properties: { sheetId: number; title: string } }) => ({
      sheetId: s.properties.sheetId,
      title: s.properties.title,
    })
  );

  // Seed header rows only (no fake data).
  const valuesUrl = `${SHEETS_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values:batchUpdate`;
  await authorizedFetch(valuesUrl, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: [
        { range: `'Products'!A1:H1`, values: [DEFAULT_PRODUCT_HEADERS] },
        { range: `'Orders'!A1:H1`, values: [DEFAULT_ORDER_HEADERS] },
      ],
    }),
  });

  // Apply refined dark-obsidian & gold header styling.
  const styleRequests = tabs.map((tab) => ({
    repeatCell: {
      range: {
        sheetId: tab.sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
        startColumnIndex: 0,
        endColumnIndex: 8,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: { red: 0.08, green: 0.07, blue: 0.06 },
          textFormat: {
            foregroundColor: { red: 0.83, green: 0.69, blue: 0.22 },
            bold: true,
          },
          horizontalAlignment: 'LEFT',
          verticalAlignment: 'MIDDLE',
        },
      },
      fields:
        'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment)',
    },
  }));

  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: styleRequests }),
    }
  );

  return {
    spreadsheetId,
    title,
    productsSheetTitle: 'Products',
    ordersSheetTitle: 'Orders',
    tabs,
  };
}

export async function ensureTabExists(
  spreadsheetId: string,
  tabTitle: string,
  headers: string[],
  token: string
): Promise<SheetTabMeta> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId, token);
  const existing = meta.tabs.find(
    (t) => normalizeKey(t.title) === normalizeKey(tabTitle)
  );
  if (existing) return existing;

  const res = await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: tabTitle,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          },
        ],
      }),
    }
  );
  const result = await res.json();
  const added = result.replies?.[0]?.addSheet?.properties;
  const endCol = columnIndexToLetter(headers.length - 1);

  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(
      `${escapeSheetTitle(tabTitle)}!A1:${endCol}1`
    )}?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [headers] }),
    }
  );

  return {
    sheetId: added?.sheetId ?? 0,
    title: added?.title ?? tabTitle,
  };
}

function findHeaderIndex(headers: string[], aliases: string[]): number {
  const normalized = headers.map(normalizeKey);
  for (const alias of aliases) {
    const idx = normalized.indexOf(normalizeKey(alias));
    if (idx !== -1) return idx;
  }
  return -1;
}

export async function loadStoreData(
  config: SpreadsheetConfig,
  token: string
): Promise<{
  products: Product[];
  orders: Order[];
  schema: SheetSchema;
  tabs: SheetTabMeta[];
  title: string;
}> {
  const meta = await fetchSpreadsheetMetadata(config.spreadsheetId, token);
  const productsTab = meta.tabs.find(
    (t) => t.title === config.productsSheetTitle
  );
  const ordersTab = meta.tabs.find((t) => t.title === config.ordersSheetTitle);

  if (!productsTab || !ordersTab) {
    throw new WorkspaceApiError(
      'Selected Products or Orders tab was not found in this spreadsheet.',
      404
    );
  }

  const ranges = [
    `${escapeSheetTitle(productsTab.title)}!A1:Z1000`,
    `${escapeSheetTitle(ordersTab.title)}!A1:Z1000`,
  ];
  const qs = ranges
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');
  const res = await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      config.spreadsheetId
    )}/values:batchGet?${qs}`,
    token
  );
  const data = await res.json();
  const valueRanges: Array<{ values?: string[][] }> = data.valueRanges ?? [];

  const productRows = valueRanges[0]?.values ?? [];
  const orderRows = valueRanges[1]?.values ?? [];

  const productsHeaders =
    productRows.length > 0 ? productRows[0] : [...DEFAULT_PRODUCT_HEADERS];
  const ordersHeaders =
    orderRows.length > 0 ? orderRows[0] : [...DEFAULT_ORDER_HEADERS];

  // Parse Products
  const pIdIdx = findHeaderIndex(productsHeaders, ['ProductID', 'ID', 'SKU']);
  const pNameIdx = findHeaderIndex(productsHeaders, [
    'ProductName',
    'Name',
    'Title',
    'Item',
  ]);
  const pCatIdx = findHeaderIndex(productsHeaders, ['Category', 'Type', 'Group']);
  const pCoveringIdx = findHeaderIndex(productsHeaders, [
    'CoveringType',
    'Covering',
    'Plating',
    'Finish',
    'Material',
  ]);
  const pPriceIdx = findHeaderIndex(productsHeaders, [
    'Price',
    'UnitPrice',
    'Amount',
    'Rate',
  ]);
  const pStockIdx = findHeaderIndex(productsHeaders, [
    'StockQuantity',
    'Stock',
    'Quantity',
    'Qty',
  ]);
  const pDescIdx = findHeaderIndex(productsHeaders, [
    'Description',
    'Details',
    'Notes',
  ]);
  const pImgIdx = findHeaderIndex(productsHeaders, [
    'ImageURL',
    'Image',
    'PhotoURL',
    'Photo',
    'Picture',
  ]);

  const products: Product[] = [];
  for (let i = 1; i < productRows.length; i++) {
    const row = productRows[i] ?? [];
    const hasAnyValue = row.some((cell) => (cell ?? '').trim() !== '');
    if (!hasAnyValue) continue;

    const getCell = (idx: number) => (idx >= 0 ? (row[idx] ?? '').trim() : '');
    const category = getCell(pCatIdx);
    const coveringType = getCell(pCoveringIdx) || category;

    products.push({
      rowNumber: i + 1,
      productId: getCell(pIdIdx) || `ROW-${i + 1}`,
      productName: getCell(pNameIdx) || 'Untitled Piece',
      category: category || 'General',
      coveringType: coveringType || 'Gold Covering',
      price: parseNumeric(getCell(pPriceIdx)),
      stockQuantity: Math.max(0, Math.round(parseNumeric(getCell(pStockIdx)))),
      description: getCell(pDescIdx),
      imageUrl: normalizeDisplayImageUrl(getCell(pImgIdx)),
    });
  }

  // Parse Orders
  const oIdIdx = findHeaderIndex(ordersHeaders, ['OrderID', 'ID', 'OrderNo']);
  const oCustIdx = findHeaderIndex(ordersHeaders, [
    'CustomerName',
    'Customer',
    'Client',
    'Buyer',
    'Name',
  ]);
  const oPhoneIdx = findHeaderIndex(ordersHeaders, [
    'Phone',
    'Mobile',
    'Contact',
    'PhoneNumber',
  ]);
  const oItemsIdx = findHeaderIndex(ordersHeaders, [
    'Items',
    'Products',
    'ProductName',
    'OrderItems',
    'Description',
  ]);
  const oTotalIdx = findHeaderIndex(ordersHeaders, [
    'TotalAmount',
    'Total',
    'Amount',
    'Price',
    'Value',
  ]);
  const oStatusIdx = findHeaderIndex(ordersHeaders, [
    'OrderStatus',
    'Status',
    'State',
  ]);
  const oDateIdx = findHeaderIndex(ordersHeaders, [
    'OrderDate',
    'Date',
    'CreatedAt',
    'Timestamp',
  ]);
  const oAddrIdx = findHeaderIndex(ordersHeaders, [
    'Address',
    'ShippingAddress',
    'City',
    'Location',
  ]);

  const orders: Order[] = [];
  for (let i = 1; i < orderRows.length; i++) {
    const row = orderRows[i] ?? [];
    const hasAnyValue = row.some((cell) => (cell ?? '').trim() !== '');
    if (!hasAnyValue) continue;

    const getCell = (idx: number) => (idx >= 0 ? (row[idx] ?? '').trim() : '');
    orders.push({
      rowNumber: i + 1,
      orderId: getCell(oIdIdx) || `ORD-${i + 1}`,
      customerName: getCell(oCustIdx) || 'Customer',
      phone: getCell(oPhoneIdx),
      items: getCell(oItemsIdx),
      totalAmount: parseNumeric(getCell(oTotalIdx)),
      orderStatus: getCell(oStatusIdx) || 'Pending',
      orderDate: getCell(oDateIdx),
      address: getCell(oAddrIdx),
    });
  }

  return {
    products,
    orders,
    schema: {
      productsHeaders,
      ordersHeaders,
      productsSheetId: productsTab.sheetId,
      ordersSheetId: ordersTab.sheetId,
    },
    tabs: meta.tabs,
    title: meta.title,
  };
}

function mapProductToRow(headers: string[], input: ProductInput): string[] {
  const row = headers.map(() => '');
  const setByAliases = (aliases: string[], val: string) => {
    const idx = findHeaderIndex(headers, aliases);
    if (idx >= 0) row[idx] = val;
  };

  setByAliases(['ProductID', 'ID', 'SKU'], input.productId);
  setByAliases(['ProductName', 'Name', 'Title', 'Item'], input.productName);
  setByAliases(['Category', 'Type', 'Group'], input.category);
  setByAliases(
    ['CoveringType', 'Covering', 'Plating', 'Finish', 'Material'],
    input.coveringType
  );
  setByAliases(['Price', 'UnitPrice', 'Amount', 'Rate'], String(input.price));
  setByAliases(
    ['StockQuantity', 'Stock', 'Quantity', 'Qty'],
    String(Math.max(0, Math.round(input.stockQuantity)))
  );
  setByAliases(['Description', 'Details', 'Notes'], input.description);
  setByAliases(
    ['ImageURL', 'Image', 'PhotoURL', 'Photo', 'Picture'],
    normalizeDisplayImageUrl(input.imageUrl)
  );

  return row;
}

function mapOrderToRow(headers: string[], input: OrderInput): string[] {
  const row = headers.map(() => '');
  const setByAliases = (aliases: string[], val: string) => {
    const idx = findHeaderIndex(headers, aliases);
    if (idx >= 0) row[idx] = val;
  };

  setByAliases(['OrderID', 'ID', 'OrderNo'], input.orderId);
  setByAliases(
    ['CustomerName', 'Customer', 'Client', 'Buyer', 'Name'],
    input.customerName
  );
  setByAliases(['Phone', 'Mobile', 'Contact', 'PhoneNumber'], input.phone);
  setByAliases(
    ['Items', 'Products', 'ProductName', 'OrderItems', 'Description'],
    input.items
  );
  setByAliases(
    ['TotalAmount', 'Total', 'Amount', 'Price', 'Value'],
    String(input.totalAmount)
  );
  setByAliases(['OrderStatus', 'Status', 'State'], input.orderStatus);
  setByAliases(['OrderDate', 'Date', 'CreatedAt', 'Timestamp'], input.orderDate);
  setByAliases(['Address', 'ShippingAddress', 'City', 'Location'], input.address);

  return row;
}

export async function addProductRow(
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  input: ProductInput,
  token: string
): Promise<void> {
  const activeHeaders =
    headers.length > 0 ? headers : DEFAULT_PRODUCT_HEADERS;
  const row = mapProductToRow(activeHeaders, input);
  const endCol = columnIndexToLetter(activeHeaders.length - 1);
  const range = `${escapeSheetTitle(sheetTitle)}!A:${endCol}`;

  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(
      range
    )}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function updateProductRow(
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  rowNumber: number,
  input: ProductInput,
  token: string
): Promise<void> {
  const activeHeaders =
    headers.length > 0 ? headers : DEFAULT_PRODUCT_HEADERS;
  const row = mapProductToRow(activeHeaders, input);
  const endCol = columnIndexToLetter(activeHeaders.length - 1);
  const range = `${escapeSheetTitle(sheetTitle)}!A${rowNumber}:${endCol}${rowNumber}`;

  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function addOrderRow(
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  input: OrderInput,
  token: string
): Promise<void> {
  const activeHeaders = headers.length > 0 ? headers : DEFAULT_ORDER_HEADERS;
  const row = mapOrderToRow(activeHeaders, input);
  const endCol = columnIndexToLetter(activeHeaders.length - 1);
  const range = `${escapeSheetTitle(sheetTitle)}!A:${endCol}`;

  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(
      range
    )}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function updateOrderRow(
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  rowNumber: number,
  input: OrderInput,
  token: string
): Promise<void> {
  const activeHeaders = headers.length > 0 ? headers : DEFAULT_ORDER_HEADERS;
  const row = mapOrderToRow(activeHeaders, input);
  const endCol = columnIndexToLetter(activeHeaders.length - 1);
  const range = `${escapeSheetTitle(sheetTitle)}!A${rowNumber}:${endCol}${rowNumber}`;

  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function deleteSheetRow(
  spreadsheetId: string,
  sheetId: number,
  rowNumber: number,
  token: string
): Promise<void> {
  await authorizedFetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          },
        ],
      }),
    }
  );
}

// --- Google Drive Photo Upload (drive.file scope) ---

async function findOrCreatePhotosFolder(token: string): Promise<string> {
  const folderName = 'Sri Covering Jewelry Photos';
  const query = encodeURIComponent(
    `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await authorizedFetch(
    `${DRIVE_BASE}/files?q=${query}&fields=files(id,name)&pageSize=5`,
    token
  );
  const searchData = await searchRes.json();
  if (searchData.files?.[0]?.id) {
    return searchData.files[0].id as string;
  }

  const createRes = await authorizedFetch(`${DRIVE_BASE}/files`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = await createRes.json();
  return created.id as string;
}

async function compressImageIfNeeded(file: File): Promise<{
  blob: Blob;
  mimeType: string;
  extension: string;
}> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return {
      blob: file,
      mimeType: file.type || 'image/jpeg',
      extension: file.name.split('.').pop() || 'jpg',
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height / width) * maxDim);
            width = maxDim;
          } else {
            width = Math.round((width / height) * maxDim);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, mimeType: file.type, extension: 'jpg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, mimeType: 'image/jpeg', extension: 'jpg' });
            } else {
              resolve({ blob: file, mimeType: file.type, extension: 'jpg' });
            }
          },
          'image/jpeg',
          0.86
        );
      };
      img.onerror = () =>
        resolve({ blob: file, mimeType: file.type, extension: 'jpg' });
      img.src = reader.result as string;
    };
    reader.onerror = () =>
      resolve({ blob: file, mimeType: file.type, extension: 'jpg' });
    reader.readAsDataURL(file);
  });
}

export async function uploadProductPhotoToDrive(
  file: File,
  productLabel: string,
  token: string
): Promise<string> {
  const folderId = await findOrCreatePhotosFolder(token);
  const { blob, mimeType, extension } = await compressImageIfNeeded(file);

  const safeLabel = productLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'jewelry-item';
  const fileName = `${safeLabel}-${Date.now()}.${extension}`;

  const form = new FormData();
  form.append(
    'metadata',
    new Blob(
      [
        JSON.stringify({
          name: fileName,
          parents: [folderId],
        }),
      ],
      { type: 'application/json' }
    )
  );
  form.append('file', blob, fileName);

  const uploadRes = await authorizedFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name`,
    token,
    {
      method: 'POST',
      body: form,
    }
  );
  const uploaded = await uploadRes.json();
  const fileId = uploaded.id as string;

  // Allow link-based viewing so catalog images load reliably across browsers.
  try {
    await authorizedFetch(
      `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}/permissions`,
      token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone',
        }),
      }
    );
  } catch (err) {
    // Non-fatal if Workspace domain policy restricts public link sharing.
    console.warn('Could not set public read permission on uploaded image:', err);
  }

  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
}
