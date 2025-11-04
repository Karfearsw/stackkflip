import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  userAgent: string;
  isGuestUser: boolean;
}

interface ChartPerformanceMetric {
  chartType: string;
  renderTime: number;
  dataSize: number;
  isGuestData: boolean;
  timestamp: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private chartMetrics: ChartPerformanceMetric[] = [];
  private isGuestUser: boolean = false;

  constructor() {
    this.initializeWebVitals();
    this.checkGuestStatus();
  }

  private checkGuestStatus() {
    if (typeof window !== 'undefined') {
      this.isGuestUser = localStorage.getItem('guestAccess') === 'true';
    }
  }

  private initializeWebVitals() {
    if (typeof window === 'undefined') return;

    getCLS(this.onVitalMetric.bind(this));
    getFID(this.onVitalMetric.bind(this));
    getFCP(this.onVitalMetric.bind(this));
    getLCP(this.onVitalMetric.bind(this));
    getTTFB(this.onVitalMetric.bind(this));
  }

  private onVitalMetric(metric: any) {
    const performanceMetric: PerformanceMetric = {
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      timestamp: Date.now(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      isGuestUser: this.isGuestUser,
    };

    this.metrics.push(performanceMetric);
    this.reportMetric(performanceMetric);
  }

  public measureChartRender(
    chartType: string,
    renderFunction: () => void,
    dataSize: number,
    isGuestData: boolean = false
  ): number {
    const startTime = performance.now();
    
    renderFunction();
    
    const endTime = performance.now();
    const renderTime = endTime - startTime;

    const chartMetric: ChartPerformanceMetric = {
      chartType,
      renderTime,
      dataSize,
      isGuestData,
      timestamp: Date.now(),
    };

    this.chartMetrics.push(chartMetric);
    this.reportChartMetric(chartMetric);

    return renderTime;
  }

  public measureAsyncOperation<T>(
    operationName: string,
    operation: () => Promise<T>
  ): Promise<{ result: T; duration: number }> {
    const startTime = performance.now();
    
    return operation().then(result => {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      console.log(`${operationName} completed in ${duration.toFixed(2)}ms`);
      
      return { result, duration };
    });
  }

  private reportMetric(metric: PerformanceMetric) {
    // In development, log to console
    if (process.env.NODE_ENV === 'development') {
      console.log('Performance Metric:', metric);
    }

    // In production, send to analytics service
    if (process.env.NODE_ENV === 'production') {
      this.sendToAnalytics('/api/analytics/performance', metric);
    }
  }

  private reportChartMetric(metric: ChartPerformanceMetric) {
    // Log chart performance metrics
    console.log('Chart Performance:', metric);

    // Alert if chart rendering is slow
    if (metric.renderTime > 1000) {
      console.warn(`Slow chart rendering detected: ${metric.chartType} took ${metric.renderTime.toFixed(2)}ms`);
    }

    // In production, send to analytics service
    if (process.env.NODE_ENV === 'production') {
      this.sendToAnalytics('/api/analytics/chart-performance', metric);
    }
  }

  private async sendToAnalytics(endpoint: string, data: any) {
    try {
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error('Failed to send analytics data:', error);
    }
  }

  public getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  public getChartMetrics(): ChartPerformanceMetric[] {
    return [...this.chartMetrics];
  }

  public getAverageChartRenderTime(chartType?: string): number {
    const relevantMetrics = chartType 
      ? this.chartMetrics.filter(m => m.chartType === chartType)
      : this.chartMetrics;

    if (relevantMetrics.length === 0) return 0;

    const totalTime = relevantMetrics.reduce((sum, metric) => sum + metric.renderTime, 0);
    return totalTime / relevantMetrics.length;
  }

  public getPerformanceReport(): {
    webVitals: PerformanceMetric[];
    chartMetrics: ChartPerformanceMetric[];
    averageRenderTimes: Record<string, number>;
    guestUserMetrics: {
      totalMetrics: number;
      averageRenderTime: number;
    };
  } {
    const chartTypes = [...new Set(this.chartMetrics.map(m => m.chartType))];
    const averageRenderTimes = chartTypes.reduce((acc, type) => {
      acc[type] = this.getAverageChartRenderTime(type);
      return acc;
    }, {} as Record<string, number>);

    const guestMetrics = this.chartMetrics.filter(m => m.isGuestData);
    const guestUserMetrics = {
      totalMetrics: guestMetrics.length,
      averageRenderTime: guestMetrics.length > 0 
        ? guestMetrics.reduce((sum, m) => sum + m.renderTime, 0) / guestMetrics.length 
        : 0,
    };

    return {
      webVitals: this.getMetrics(),
      chartMetrics: this.getChartMetrics(),
      averageRenderTimes,
      guestUserMetrics,
    };
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Hook for React components
export function usePerformanceMonitor() {
  return {
    measureChartRender: performanceMonitor.measureChartRender.bind(performanceMonitor),
    measureAsyncOperation: performanceMonitor.measureAsyncOperation.bind(performanceMonitor),
    getMetrics: performanceMonitor.getMetrics.bind(performanceMonitor),
    getChartMetrics: performanceMonitor.getChartMetrics.bind(performanceMonitor),
    getPerformanceReport: performanceMonitor.getPerformanceReport.bind(performanceMonitor),
  };
}