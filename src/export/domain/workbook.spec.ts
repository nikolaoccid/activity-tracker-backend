import * as exceljs from 'exceljs';

import { buildWorkbook } from './workbook';
import { HEADERS } from './workbook-layout';

describe('buildWorkbook', () => {
  const user = {
    guardianName: 'Sam',
    guardianSurname: 'Smith',
    email: 'sam@example.com',
    mobilePhone: '091 000 0001',
    childName: 'Emma',
    childSurname: 'Smith',
    dateOfBirth: new Date('2015-05-17T00:00:00Z'),
    oib: '00000000001',
    address: '1 Demo Street',
    city: 'Springfield',
    school: 'Demo School',
  };

  async function roundTrip(book: exceljs.Workbook) {
    const loaded = new exceljs.Workbook();
    await loaded.xlsx.load(await book.xlsx.writeBuffer());
    return loaded;
  }

  it('makes one sheet per school year with a header row and a row per enrolment', async () => {
    const book = await roundTrip(
      buildWorkbook([
        {
          startYear: 2025,
          enrolments: [
            { status: 'active', dateOfEnrollment: new Date(), user, studentOnActivity: [] },
          ],
        },
        { startYear: 2024, enrolments: [] },
      ]),
    );

    expect(book.worksheets.map((sheet) => sheet.name)).toEqual(['2025 - 2026', '2024 - 2025']);
    const [newest, oldest] = book.worksheets;
    expect(newest.rowCount).toBe(2);
    expect(newest.getRow(1).getCell(1).value).toBe(HEADERS[0]);
    expect(newest.getRow(2).getCell(1).value).toBe('Sam Smith');
    expect(oldest.rowCount).toBe(1);
  });

  it('makes a workbook even when there are no school years', async () => {
    const book = await roundTrip(buildWorkbook([]));

    expect(book.worksheets).toHaveLength(0);
  });
});
