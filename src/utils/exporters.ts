import { jsPDF } from 'jspdf';
import { TRANSACTION_TYPE_LABELS } from '../constants/categories';
import { Transaction, Wallet } from '../types/finance';
import { formatDateID, formatIDR } from './formatters';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  wallets: Wallet[],
  filename = 'laporan-alexa-finance.csv'
): void {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const headers = [
    'Tanggal',
    'Waktu',
    'Jenis Transaksi',
    'Kategori',
    'Subkategori',
    'Dompet',
    'Dompet Tujuan',
    'Nominal (IDR)',
    'Keterangan',
    'Alasan Keputusan',
    'Catatan',
  ];

  const escapeCell = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    formatDateID(tx.date, 'short'),
    tx.time,
    TRANSACTION_TYPE_LABELS[tx.type] || tx.type,
    tx.category,
    tx.subcategory,
    walletMap.get(tx.walletId) || '-',
    tx.toWalletId ? walletMap.get(tx.toWalletId) || '-' : '-',
    tx.amount,
    tx.description,
    tx.decisionReason || '-',
    tx.notes || '-',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  downloadBlob(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportTransactionsToExcel(
  transactions: Transaction[],
  wallets: Wallet[],
  title: string,
  filename = 'laporan-alexa-finance.xls'
): void {
  const walletMap = new Map(wallets.map((w) => [w.id, w.name]));
  const escapeXml = (s: string | number | undefined) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const rowsXml = transactions
    .map(
      (tx) => `<Row>
        <Cell><Data ss:Type="String">${escapeXml(formatDateID(tx.date, 'short'))}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(tx.time)}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(TRANSACTION_TYPE_LABELS[tx.type] || tx.type)}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(tx.category)}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(tx.subcategory)}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(walletMap.get(tx.walletId) || '-')}</Data></Cell>
        <Cell><Data ss:Type="Number">${tx.amount}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(tx.description)}</Data></Cell>
      </Row>`
    )
    .join('\n');

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Laporan Keuangan">
    <Table>
      <Row>
        <Cell><Data ss:Type="String">${escapeXml(title)}</Data></Cell>
      </Row>
      <Row>
        <Cell><Data ss:Type="String">Tanggal</Data></Cell>
        <Cell><Data ss:Type="String">Waktu</Data></Cell>
        <Cell><Data ss:Type="String">Jenis</Data></Cell>
        <Cell><Data ss:Type="String">Kategori</Data></Cell>
        <Cell><Data ss:Type="String">Subkategori</Data></Cell>
        <Cell><Data ss:Type="String">Dompet</Data></Cell>
        <Cell><Data ss:Type="String">Nominal (IDR)</Data></Cell>
        <Cell><Data ss:Type="String">Keterangan</Data></Cell>
      </Row>
      ${rowsXml}
    </Table>
  </Worksheet>
</Workbook>`;

  downloadBlob(
    new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' }),
    filename
  );
}

export function exportReportToPDF(params: {
  title: string;
  periodLabel: string;
  userName: string;
  summaryRows: Array<{ label: string; value: string }>;
  transactions: Transaction[];
  wallets: Wallet[];
  filename?: string;
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const walletMap = new Map(params.wallets.map((w) => [w.id, w.name]));

  // Header
  doc.setFillColor(58, 111, 216);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(248, 250, 255);
  doc.setFontSize(16);
  doc.text('ALEXA FINANCE', 14, 12);
  doc.setFontSize(9);
  doc.text('Beyond Numbers. Build Your Future.', 14, 18);
  doc.text(`Pemilik Akun: ${params.userName}`, 14, 23);

  doc.setTextColor(26, 68, 107);
  doc.setFontSize(13);
  doc.text(params.title, 14, 38);
  doc.setFontSize(9.5);
  doc.setTextColor(77, 115, 153);
  doc.text(`Periode: ${params.periodLabel}`, 14, 44);

  // Summary box
  let y = 52;
  doc.setDrawColor(201, 214, 239);
  doc.setFillColor(248, 250, 255);
  doc.roundedRect(14, y, 182, 8 + params.summaryRows.length * 6.5, 2, 2, 'FD');
  y += 6;
  doc.setFontSize(9.5);
  for (const row of params.summaryRows) {
    doc.setTextColor(77, 115, 153);
    doc.text(row.label, 18, y);
    doc.setTextColor(26, 68, 107);
    doc.text(row.value, 192, y, { align: 'right' });
    y += 6.5;
  }

  y += 8;
  doc.setFontSize(11);
  doc.setTextColor(26, 68, 107);
  doc.text('Rincian Transaksi', 14, y);
  y += 6;

  doc.setFontSize(8.5);
  doc.setFillColor(234, 246, 255);
  doc.rect(14, y - 4, 182, 7, 'F');
  doc.text('Tanggal & Jam', 16, y);
  doc.text('Jenis', 45, y);
  doc.text('Kategori / Keterangan', 75, y);
  doc.text('Dompet', 138, y);
  doc.text('Nominal', 193, y, { align: 'right' });
  y += 6;

  for (const tx of params.transactions.slice(0, 45)) {
    if (y > 275) {
      doc.addPage();
      y = 18;
    }
    doc.setTextColor(40, 60, 90);
    doc.text(`${formatDateID(tx.date, 'short')} ${tx.time}`, 16, y);
    doc.text((TRANSACTION_TYPE_LABELS[tx.type] || tx.type).slice(0, 14), 45, y);
    const desc = `${tx.category}: ${tx.description || tx.subcategory}`.slice(0, 32);
    doc.text(desc, 75, y);
    doc.text((walletMap.get(tx.walletId) || '-').slice(0, 14), 138, y);
    doc.text(formatIDR(tx.amount), 193, y, { align: 'right' });
    y += 5.8;
  }

  if (params.transactions.length > 45) {
    y += 4;
    doc.setTextColor(100, 116, 139);
    doc.text(`* Menampilkan 45 dari ${params.transactions.length} transaksi. Gunakan ekspor CSV/Excel untuk daftar lengkap.`, 14, y);
  }

  doc.save(params.filename || 'laporan-alexa-finance.pdf');
}

export function exportFullJsonBackup(data: unknown, filename = 'backup-alexa-finance.json'): void {
  const json = JSON.stringify(data, null, 2);
  downloadBlob(new Blob([json], { type: 'application/json;charset=utf-8;' }), filename);
}
