// PDF Export Utility for Feature Status Reports
// This utility provides functions to generate PDF reports from feature data

interface PDFExportOptions {
  title?: string;
  subtitle?: string;
  includeCharts?: boolean;
  includeDetails?: boolean;
  format?: 'A4' | 'Letter';
  orientation?: 'portrait' | 'landscape';
}

interface FeatureData {
  id: string;
  name: string;
  status: string;
  completion_percent: number;
  priority: string;
  category: string;
  target_completion_date?: string;
  owner?: {
    firstName: string;
    lastName: string;
  };
  team_assignments?: Array<{
    user: {
      firstName: string;
      lastName: string;
    };
    role?: string;
  }>;
  blockers?: Array<{
    title: string;
    severity: string;
  }>;
}

export class PDFExportService {
  private static instance: PDFExportService;

  public static getInstance(): PDFExportService {
    if (!PDFExportService.instance) {
      PDFExportService.instance = new PDFExportService();
    }
    return PDFExportService.instance;
  }

  /**
   * Generate PDF report from feature data
   * Note: This is a placeholder implementation. In a real application,
   * you would integrate with a PDF library like jsPDF, Puppeteer, or a server-side solution.
   */
  async generateFeatureReport(
    features: FeatureData[],
    options: PDFExportOptions = {}
  ): Promise<Blob> {
    const {
      title = 'Feature Status Report',
      subtitle = `Generated on ${new Date().toLocaleDateString()}`,
      includeCharts = true,
      includeDetails = true,
      format = 'A4',
      orientation = 'portrait'
    } = options;

    // For now, we'll create an HTML version that can be printed to PDF
    const htmlContent = this.generateHTMLReport(features, {
      title,
      subtitle,
      includeCharts,
      includeDetails
    });

    // Convert HTML to PDF using browser's print functionality
    // In a production environment, you'd use a proper PDF library
    return this.htmlToPDF(htmlContent, { format, orientation });
  }

  /**
   * Generate Excel/CSV export
   */
  async generateExcelReport(features: FeatureData[]): Promise<Blob> {
    const csvContent = this.generateCSV(features);
    return new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  }

  /**
   * Generate summary report with key metrics
   */
  async generateSummaryReport(features: FeatureData[]): Promise<Blob> {
    const metrics = this.calculateMetrics(features);
    const htmlContent = this.generateSummaryHTML(metrics, features);
    return this.htmlToPDF(htmlContent);
  }

  /**
   * Generate deadline tracking report
   */
  async generateDeadlineReport(features: FeatureData[]): Promise<Blob> {
    const deadlineData = this.analyzeDeadlines(features);
    const htmlContent = this.generateDeadlineHTML(deadlineData);
    return this.htmlToPDF(htmlContent);
  }

  private generateHTMLReport(
    features: FeatureData[],
    options: {
      title: string;
      subtitle: string;
      includeCharts: boolean;
      includeDetails: boolean;
    }
  ): string {
    const metrics = this.calculateMetrics(features);
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${options.title}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .title {
            font-size: 28px;
            font-weight: bold;
            color: #1f2937;
            margin-bottom: 8px;
          }
          .subtitle {
            font-size: 16px;
            color: #6b7280;
          }
          .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
          }
          .metric-card {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
          }
          .metric-value {
            font-size: 32px;
            font-weight: bold;
            color: #1f2937;
          }
          .metric-label {
            font-size: 14px;
            color: #6b7280;
            margin-top: 4px;
          }
          .features-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          .features-table th,
          .features-table td {
            border: 1px solid #e5e7eb;
            padding: 12px;
            text-align: left;
          }
          .features-table th {
            background: #f9fafb;
            font-weight: 600;
          }
          .status-badge {
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: 500;
          }
          .status-completed { background: #d1fae5; color: #065f46; }
          .status-in-progress { background: #dbeafe; color: #1e40af; }
          .status-blocked { background: #fee2e2; color: #991b1b; }
          .status-not-started { background: #f3f4f6; color: #374151; }
          .priority-high { background: #fef3c7; color: #92400e; }
          .priority-medium { background: #e0e7ff; color: #3730a3; }
          .priority-low { background: #d1fae5; color: #065f46; }
          .progress-bar {
            width: 100%;
            height: 8px;
            background: #e5e7eb;
            border-radius: 4px;
            overflow: hidden;
          }
          .progress-fill {
            height: 100%;
            background: #3b82f6;
            transition: width 0.3s ease;
          }
          @media print {
            body { margin: 0; padding: 15px; }
            .page-break { page-break-before: always; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${options.title}</div>
          <div class="subtitle">${options.subtitle}</div>
        </div>

        <div class="metrics-grid">
          <div class="metric-card">
            <div class="metric-value">${metrics.total}</div>
            <div class="metric-label">Total Features</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${metrics.completed}</div>
            <div class="metric-label">Completed</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${metrics.inProgress}</div>
            <div class="metric-label">In Progress</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${metrics.blocked}</div>
            <div class="metric-label">Blocked</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${metrics.completionRate}%</div>
            <div class="metric-label">Completion Rate</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${metrics.overdue}</div>
            <div class="metric-label">Overdue</div>
          </div>
        </div>

        ${options.includeDetails ? this.generateFeaturesTable(features) : ''}
      </body>
      </html>
    `;
  }

  private generateFeaturesTable(features: FeatureData[]): string {
    const rows = features.map(feature => `
      <tr>
        <td>${feature.name}</td>
        <td>
          <span class="status-badge status-${feature.status.toLowerCase().replace(' ', '-')}">
            ${feature.status}
          </span>
        </td>
        <td>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${feature.completion_percent}%"></div>
          </div>
          <small>${feature.completion_percent}%</small>
        </td>
        <td>
          <span class="status-badge priority-${feature.priority.toLowerCase()}">
            ${feature.priority}
          </span>
        </td>
        <td>${feature.category}</td>
        <td>${feature.target_completion_date ? new Date(feature.target_completion_date).toLocaleDateString() : 'N/A'}</td>
        <td>${feature.owner ? `${feature.owner.firstName} ${feature.owner.lastName}` : 'Unassigned'}</td>
        <td>${feature.blockers?.length || 0}</td>
      </tr>
    `).join('');

    return `
      <div class="page-break">
        <h2>Feature Details</h2>
        <table class="features-table">
          <thead>
            <tr>
              <th>Feature Name</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Priority</th>
              <th>Category</th>
              <th>Target Date</th>
              <th>Owner</th>
              <th>Blockers</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  private generateCSV(features: FeatureData[]): string {
    const headers = [
      'ID',
      'Name',
      'Status',
      'Completion %',
      'Priority',
      'Category',
      'Target Date',
      'Owner',
      'Team Members',
      'Blockers Count'
    ];

    const rows = features.map(feature => [
      feature.id,
      `"${feature.name}"`,
      feature.status,
      feature.completion_percent,
      feature.priority,
      feature.category,
      feature.target_completion_date || '',
      feature.owner ? `"${feature.owner.firstName} ${feature.owner.lastName}"` : '',
      feature.team_assignments?.length || 0,
      feature.blockers?.length || 0
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  private calculateMetrics(features: FeatureData[]) {
    const total = features.length;
    const completed = features.filter(f => f.status === 'Completed').length;
    const inProgress = features.filter(f => f.status === 'In Progress').length;
    const blocked = features.filter(f => f.status === 'Blocked').length;
    const notStarted = features.filter(f => f.status === 'Not Started').length;
    
    const overdue = features.filter(f => 
      f.target_completion_date && 
      new Date(f.target_completion_date) < new Date() && 
      f.status !== 'Completed'
    ).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const avgCompletion = total > 0 
      ? Math.round(features.reduce((sum, f) => sum + f.completion_percent, 0) / total)
      : 0;

    return {
      total,
      completed,
      inProgress,
      blocked,
      notStarted,
      overdue,
      completionRate,
      avgCompletion
    };
  }

  private generateSummaryHTML(metrics: any, features: FeatureData[]): string {
    // Implementation for summary report HTML
    return this.generateHTMLReport(features, {
      title: 'Feature Status Summary',
      subtitle: `Generated on ${new Date().toLocaleDateString()}`,
      includeCharts: true,
      includeDetails: false
    });
  }

  private analyzeDeadlines(features: FeatureData[]) {
    const now = new Date();
    const oneWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const overdue = features.filter(f => 
      f.target_completion_date && 
      new Date(f.target_completion_date) < now && 
      f.status !== 'Completed'
    );

    const dueThisWeek = features.filter(f => 
      f.target_completion_date && 
      new Date(f.target_completion_date) >= now && 
      new Date(f.target_completion_date) <= oneWeek &&
      f.status !== 'Completed'
    );

    return { overdue, dueThisWeek };
  }

  private generateDeadlineHTML(deadlineData: any): string {
    // Implementation for deadline report HTML
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Deadline Tracking Report</title>
        <style>
          /* Same styles as above */
        </style>
      </head>
      <body>
        <h1>Deadline Tracking Report</h1>
        <h2>Overdue Features (${deadlineData.overdue.length})</h2>
        <!-- Overdue features table -->
        <h2>Due This Week (${deadlineData.dueThisWeek.length})</h2>
        <!-- Due this week features table -->
      </body>
      </html>
    `;
  }

  private async htmlToPDF(
    htmlContent: string, 
    options: { format?: string; orientation?: string } = {}
  ): Promise<Blob> {
    // In a real implementation, you would use a library like:
    // - jsPDF with html2canvas
    // - Puppeteer (server-side)
    // - A PDF generation service
    
    // For now, we'll return the HTML as a blob that can be printed
    return new Blob([htmlContent], { type: 'text/html' });
  }

  /**
   * Download a blob as a file
   */
  downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  /**
   * Generate and download feature report
   */
  async downloadFeatureReport(
    features: FeatureData[],
    format: 'pdf' | 'csv' | 'excel' = 'pdf',
    options: PDFExportOptions = {}
  ): Promise<void> {
    const timestamp = new Date().toISOString().split('T')[0];
    
    try {
      let blob: Blob;
      let filename: string;

      switch (format) {
        case 'csv':
          blob = await this.generateExcelReport(features);
          filename = `feature-report-${timestamp}.csv`;
          break;
        case 'excel':
          blob = await this.generateExcelReport(features);
          filename = `feature-report-${timestamp}.csv`;
          break;
        case 'pdf':
        default:
          blob = await this.generateFeatureReport(features, options);
          filename = `feature-report-${timestamp}.html`; // Would be .pdf in real implementation
          break;
      }

      this.downloadBlob(blob, filename);
    } catch (error) {
      console.error('Error generating report:', error);
      throw new Error('Failed to generate report');
    }
  }
}

// Export singleton instance
export const pdfExportService = PDFExportService.getInstance();