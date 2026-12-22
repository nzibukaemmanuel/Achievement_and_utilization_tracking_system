export type UtilizationBonusExportItem = {
  employeeId: string;
  fullName: string | null;
  startDate: string;
  endDate: string;
  maxPercentOfSalary: number | null;
  utilizationMonth1: string;
  utilizationScore1: number;
  utilizationCapAmount1: number;
  utilizationMonth2: string;
  utilizationScore2: number;
  utilizationCapAmount2: number;
  utilizationMonth3: string;
  utilizationScore3: number;
  utilizationCapAmount3: number;
};

export type UtilizationBonusExportMeta = {
  currentPage: number;
  totalPages: number;
  isLast: boolean;
};

export type UtilizationBonusExportResponse = {
  utilizationBonusExport: {
    content: UtilizationBonusExportItem[];
    meta: UtilizationBonusExportMeta;
  };
};

export type UtilizationBonusExportVars = {
  input: {
    bonusPeriodId: string;
    country?: string | null;
    page: {
      page: number;
      pageSize: number;
    };
  };
};

/** File formats the Finance view can export the utilization bonus in. */
export type UtilizationBonusExportFormat = 'excel' | 'pdf';
