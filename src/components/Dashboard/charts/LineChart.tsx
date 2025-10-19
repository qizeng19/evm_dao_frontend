'use client';

import { useEffect, useRef } from 'react';
import { Empty } from 'antd';
import { ChartSeries } from '@/types/dashboard';
import * as echarts from 'echarts/core';
import { LineChart as EChartsLine } from 'echarts/charts';
import { TooltipComponent, GridComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// 注册必要的组件
echarts.use([TooltipComponent, GridComponent, LegendComponent, EChartsLine, CanvasRenderer]);

interface LineChartProps {
  series: ChartSeries[];
  height: number;
}

export default function LineChart({ series, height }: LineChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    // 初始化图表
    if (chartRef.current) {
      if (!chartInstance.current) {
        chartInstance.current = echarts.init(chartRef.current);
      }

      // 获取所有X轴数据点
      const xAxisData = series.reduce((acc, curr) => {
        curr.data.forEach(point => {
          if (!acc.includes(point.x)) {
            acc.push(point.x);
          }
        });
        return acc;
      }, [] as (string | number)[]);

      // 排序X轴数据（如果是日期字符串）
      if (typeof xAxisData[0] === 'string') {
        xAxisData.sort((a, b) => {
          const dateA = new Date(a as string);
          const dateB = new Date(b as string);
          return dateA.getTime() - dateB.getTime();
        });
      }

      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross',
            label: {
              backgroundColor: '#6a7985'
            }
          }
        },
        legend: {
          data: series.map(s => s.name),
          bottom: 0
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '10%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: xAxisData,
          axisLabel: {
            formatter: (value: string) => {
              // 如果是日期，只显示月/日
              if (value.includes('/')) {
                const parts = value.split('/');
                return `${parts[1]}/${parts[2]}`;
              }
              return value;
            }
          }
        },
        yAxis: {
          type: 'value'
        },
        series: series.map(s => ({
          name: s.name,
          type: 'line',
          data: s.data.map(point => ({
            name: point.x,
            value: point.y
          })),
          color: s.color,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            width: 3
          }
        }))
      };

      chartInstance.current.setOption(option);
    }

    // 清理函数
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, [series]);

  // 响应窗口大小变化
  useEffect(() => {
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  if (!series || series.length === 0 || series[0].data.length === 0) {
    return <Empty description="暂无数据" />;
  }

  return <div ref={chartRef} style={{ height, width: '100%' }} />;
}
