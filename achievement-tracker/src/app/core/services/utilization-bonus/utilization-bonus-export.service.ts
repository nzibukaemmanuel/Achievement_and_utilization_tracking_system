import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { saveAs } from 'file-saver';
import ExcelJS from 'exceljs';
import { UTILIZATION_BONUS_EXPORT } from '@graphql/queries/utilization-bonus.queries';
import {
  UtilizationBonusExportItem,
  UtilizationBonusExportResponse,
  UtilizationBonusExportVars,
} from '@core/types/utilization-bonus.types';
import { firstValueFrom } from 'rxjs';

const HEADERS = [
  'Employee ID',
  'Full name',
  'Start date',
  'End date',
  'Max % of salary',
  'Utilization month 1',
  'Utilization score 1',
  'Utilization cap amount 1',
  'Utilization month 2',
  'Utilization score 2',
  'Utilization cap amount 2',
  'Utilization month 3',
  'Utilization score 3',
  'Utilization cap amount 3',
];

@Injectable({ providedIn: 'root' })
export class UtilizationBonusExportService {
  private readonly apollo = inject(Apollo);

  public async export(piPeriodId: string): Promise<void> {
    const pageSize = 250;
    const all: UtilizationBonusExportItem[] = [];
    let page = 0;
    let isLast = false;

    while (!isLast) {
      const vars: UtilizationBonusExportVars = {
        input: {
          piPeriodId,
          page: { page, pageSize },
        },
      };

      const result = (await firstValueFrom(
        this.apollo.query<UtilizationBonusExportResponse, UtilizationBonusExportVars>({
          query: UTILIZATION_BONUS_EXPORT,
          variables: vars,
          fetchPolicy: 'network-only',
        }),
      )) as { data: UtilizationBonusExportResponse };

      const pageContent = result.data.utilizationBonusExport.content || [];
      all.push(...pageContent);
      isLast = result.data.utilizationBonusExport.meta.isLast;
      page += 1;
    }

    await this.buildAndSaveWorkbook(all, piPeriodId);
  }

  private async buildAndSaveWorkbook(items: UtilizationBonusExportItem[], piPeriodId: string) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Achievement Tracker';

    const ws = wb.addWorksheet('Utilization bonus');

    ws.addRow(HEADERS);
    items.forEach((it) => {
      ws.addRow([
        it.employeeId,
        it.fullName,
        it.startDate,
        it.endDate,
        it.maxPercentOfSalary,
        it.utilizationMonth1,
        it.utilizationScore1,
        it.utilizationCapAmount1,
        it.utilizationMonth2,
        it.utilizationScore2,
        it.utilizationCapAmount2,
        it.utilizationMonth3,
        it.utilizationScore3,
        it.utilizationCapAmount3,
      ]);
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, `utilization-bonus-${piPeriodId}.xlsx`);
  }
}
