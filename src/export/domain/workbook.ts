import * as exceljs from 'exceljs';

import { SchoolYearExport } from './export-records';
import { buildRow, HEADERS, worksheetName } from './workbook-layout';

const STRIPE = 'edf3fa';

/** One sheet per school year, newest first as given. */
export function buildWorkbook(schoolYears: SchoolYearExport[]) {
  const book = new exceljs.Workbook();
  for (const { startYear, enrolments } of schoolYears) {
    const sheet = book.addWorksheet(worksheetName(startYear));
    sheet.columns = HEADERS.map((header) => ({
      header,
      width: Math.max(header.length, 25),
    }));
    sheet.addRows(enrolments.map(buildRow));
  }
  styleSheets(book);
  return book;
}

function styleSheets(book: exceljs.Workbook) {
  book.eachSheet((sheet) => {
    sheet.eachRow((row, rowNumber) => {
      row.height = 20;
      row.alignment = { vertical: 'middle' };
      row.eachCell((cell) => {
        if (rowNumber % 2 !== 0) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: STRIPE },
          };
        }
        cell.font = { name: 'Arial', size: 13, bold: rowNumber === 1 };
      });
    });
  });
}
