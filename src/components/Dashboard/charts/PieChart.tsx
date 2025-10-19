'use client';

import { useEffect, useRef } from 'react';
import { Empty } from 'antd';
import { ChartDataPoint } from '@/types/dashboard';
import * as echarts from 'echarts/core';
import { PieChart as EChartsPie } from 'echarts/charts';
import { TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// 注册必要的组件
echarts.use([TooltipComponent, LegendComponent, EChartsPie, CanvasRenderer]);

interface PieChartProps {
  data: ChartDataPoint[];
  height: number;
}

export default function PieChart({ data, height }: PieChartProps) {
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
          trigger: 'item',
          formatter: '{a} <br/>{b}: {c} ({d}%)'
        },
        legend: {
          orient: 'horizontal',
          bottom: 10,
          data: data.map(item => item.x)
        },
        series: [
          {
            name: '提案状态',
            type: 'pie',
            radius: ['40%', '70%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 10,
              borderColor: '#fff',
              borderWidth: 2
            },
            label: {
              show: false,
              position: 'center'
            },
            emphasis: {
              label: {
                show: true,
                fontSize: '18',
                fontWeight: 'bold'
              }
            },
            labelLine: {
              show: false
            },
            data: data.map(item => ({
              value: item.y,
              name: item.x
            }))
          }
        ],
        color: ['#1890ff', '#52c41a', '#f5222d', '#faad14', '#722ed1']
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
  }, [data]);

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
