import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { formatCurrency } from '@/utils/currency';
import type { Budget, CurrencyCode, Transaction } from '@/types/finance';

type MonthlyRow = { month: string; label: string; income: number; expenses: number; balance: number };

export type ReportExport = {
  periodLabel: string;
  currency: CurrencyCode;
  transactions: Transaction[];
  monthlyRows: MonthlyRow[];
  income: number;
  expenses: number;
  balance: number;
  budgets: Budget[];
};

type ExportFormat = 'csv' | 'pdf';

function csvCell(value: string | number | null | undefined) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function fileSafePeriod(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function csvContent(report: ReportExport) {
  const lines = [
    'Report summary', `Period,${csvCell(report.periodLabel)}`, `Income,${report.income}`,
    `Expenses,${report.expenses}`, `Balance,${report.balance}`, '', 'Monthly overview',
    'Month,Expenses,Income,Balance',
    ...report.monthlyRows.map((row) => [row.label, row.expenses, row.income, row.balance].map(csvCell).join(',')),
    '', 'Transactions', 'Date,Type,Category,Note,Amount',
    ...report.transactions.map((transaction) => [transaction.date, transaction.type, transaction.category, transaction.note, transaction.amount].map(csvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\n')}`;
}

function pdfText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/[()]/g, '\\$&').replace(/[^\x20-\x7E]/g, '?');
}

function makePdf(report: ReportExport) {
  const configuredBudget = report.budgets.reduce((sum, budget) => sum + budget.monthlyLimit, 0);
  const budgetSpent = report.budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const detailRows = report.monthlyRows.slice(0, 12);
  const lines = [
    { text: 'Money Tracker', size: 11, y: 756 }, { text: 'Report summary', size: 22, y: 720 }, { text: report.periodLabel, size: 11, y: 697 },
    { text: `Total balance  ${formatCurrency(report.balance, report.currency)}`, size: 16, y: 660 },
    { text: `Income  ${formatCurrency(report.income, report.currency)}`, size: 11, y: 635 }, { text: `Expenses  ${formatCurrency(report.expenses, report.currency)}`, size: 11, y: 616 },
    { text: `Monthly budget  ${formatCurrency(configuredBudget, report.currency)}  |  Spent ${formatCurrency(budgetSpent, report.currency)}`, size: 10, y: 590 },
    { text: 'Monthly overview', size: 13, y: 550 }, { text: 'Month                         Expenses                 Income                    Balance', size: 9, y: 528 },
    ...detailRows.map((row, index) => ({ text: `${row.label.padEnd(17)} ${formatCurrency(row.expenses, report.currency).padEnd(24)} ${formatCurrency(row.income, report.currency).padEnd(24)} ${formatCurrency(row.balance, report.currency)}`, size: 9, y: 506 - index * 18 })),
    { text: `Transactions included: ${report.transactions.length}`, size: 10, y: Math.max(250, 486 - detailRows.length * 18) },
  ];
  const stream = lines.map((line) => `BT /F1 ${line.size} Tf 54 ${line.y} Td (${pdfText(line.text)}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let output = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(output.length); output += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xrefOffset = output.length;
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  output += offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new TextEncoder().encode(output);
}

function downloadOnWeb(content: BlobPart, filename: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportReport(report: ReportExport, format: ExportFormat) {
  const filename = `money-tracker-report-${fileSafePeriod(report.periodLabel) || 'report'}.${format}`;
  const mimeType = format === 'csv' ? 'text/csv' : 'application/pdf';
  const content = format === 'csv' ? csvContent(report) : makePdf(report);
  if (Platform.OS === 'web') {
    downloadOnWeb(content, filename, mimeType);
    return;
  }
  const file = new File(Paths.document, filename);
  file.create({ overwrite: true, intermediates: true });
  await file.write(content);
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Export report' });
}
