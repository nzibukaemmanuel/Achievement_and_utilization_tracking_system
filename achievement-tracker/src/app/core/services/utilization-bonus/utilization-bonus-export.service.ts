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
import { UTILIZATION_BONUS_EXPORT_HEADERS } from '@core/data/utilization-bonus.data';
import { BonusPeriodListItem } from '@core/types/bonus-period.types';

@Injectable({ providedIn: 'root' })
export class UtilizationBonusExportService {
  private readonly _apollo = inject(Apollo);

  public createWorkbook(): ExcelJS.Workbook {
    return new ExcelJS.Workbook();
  }

  public saveFile(blob: Blob, filename: string): void {
    saveAs(blob, filename);
  }

  public async export(bonusPeriod: BonusPeriodListItem): Promise<void> {
    const pageSize = 250;
    const all: UtilizationBonusExportItem[] = [];
    let page = 0;
    let isLast = false;

    while (!isLast) {
      const vars: UtilizationBonusExportVars = {
        input: {
          bonusPeriodId: bonusPeriod.id,
          page: { page, pageSize },
        },
      };

      const result = (await firstValueFrom(
        this._apollo.query<UtilizationBonusExportResponse, UtilizationBonusExportVars>({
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

    await this.buildAndSaveWorkbook(all, bonusPeriod);
  }

  private async buildAndSaveWorkbook(
    items: UtilizationBonusExportItem[],
    bonusPeriod: BonusPeriodListItem,
  ) {
    const wb = this.createWorkbook();
    wb.creator = 'Achievement Tracker';

    const ws = wb.addWorksheet('Utilization bonus');

    ws.addRow(UTILIZATION_BONUS_EXPORT_HEADERS);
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
    this.saveFile(blob, `utilization-bonus-${bonusPeriod.code}.xlsx`);
  }
}
