'use client';

import { useEffect, useRef } from 'react';
import { Empty } from 'antd';
import { ChartDataPoint } from '@/types/dashboard';
import * as echarts from 'echarts/core';
import { BarChart as EChartsBar } from 'echarts/charts';
import { TooltipComponent, GridComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// 注册必要的组件
echarts.use([TooltipComponent, GridComponent, LegendComponent, EChartsBar, CanvasRenderer]);

interface BarChartProps {
  data: ChartDataPoint[];
  height: number;
  color?: string;
}

export default function BarChart({ data, height, color = '#1890ff' }: BarChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    // 初始化图表
    if (chartRef.current) {
      if (!chartInstance.current) {
        chartInstance.current = echarts.init(chartRef.current);
      }

      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow'
          },
          formatter: '{b}: {c}%'
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: data.map(item => item.x),
          axisLabel: {
            interval: 0,
            rotate: 30,
            formatter: (value: string) => {
              return value.length > 10 ? value.substring(0, 10) + '...' : value;
            }
          }
        },
        yAxis: {
          type: 'value',
          name: '投票率 (%)',
          min: 0,
          max: 100
        },
        series: [
          {
            name: '投票率',
            type: 'bar',
            data: data.map(item => item.y),
            itemStyle: {
              color: color
            },
            barWidth: '40%',
            label: {
              show: true,
              position: 'top',
              formatter: '{c}%'
            }
          }
        ]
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
  }, [data, color]);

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

  if (!data || data.length === 0) {
    return <Empty description="暂无数据" />;
  }

  return <div ref={chartRef} style={{ height, width: '100%' }} />;
}
