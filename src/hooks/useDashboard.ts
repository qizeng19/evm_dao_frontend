'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { 
  DashboardData, 
  GovernanceStats, 
  VotingHistory, 
  AssetTrend, 
  MembershipGrowth,
  ChartSeries
} from '@/types/dashboard';

export function useDashboard() {
  const { address, isConnected } = useAccount();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month');

  // 获取仪表盘数据
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        
        // 在实际应用中，应该从API获取数据
        // 这里使用模拟数据
        
        // 治理统计
        const mockGovernanceStats: GovernanceStats = {
          totalProposals: 24,
          activeProposals: 3,
          executedProposals: 18,
          cancelledProposals: 3,
          averageVoterTurnout: 42.5, // 42.5%
          averageVotingPeriod: 5.2 // 5.2天
        };
        
        // 最近投票历史
        const mockVotingHistory: VotingHistory[] = [
          {
            proposalId: '1',
            title: '增加社区基金',
            forVotes: 1500,
            againstVotes: 500,
            abstainVotes: 200,
            quorum: 35, // 35%
            executed: true,
            endDate: new Date('2025-04-01')
          },
          {
            proposalId: '2',
            title: '更新治理参数',
            forVotes: 2000,
            againstVotes: 300,
            abstainVotes: 100,
            quorum: 40, // 40%
            executed: true,
            endDate: new Date('2025-03-25')
          },
          {
            proposalId: '3',
            title: '添加新的模块',
            forVotes: 800,
            againstVotes: 1200,
            abstainVotes: 300,
            quorum: 38, // 38%
            executed: false,
            endDate: new Date('2025-03-15')
          },
          {
            proposalId: '4',
            title: '调整Share分配',
            forVotes: 1800,
            againstVotes: 400,
            abstainVotes: 150,
            quorum: 45, // 45%
            executed: true,
            endDate: new Date('2025-03-05')
          },
          {
            proposalId: '5',
            title: '更新投资策略',
            forVotes: 1200,
            againstVotes: 900,
            abstainVotes: 250,
            quorum: 39, // 39%
            executed: true,
            endDate: new Date('2025-02-25')
          }
        ];
        
        // 资产趋势
        const generateAssetTrends = () => {
          const trends: AssetTrend[] = [];
          const now = new Date();
          const dayCount = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365;
          
          for (let i = dayCount - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            
            // 生成一些随机波动的数据
            const baseEth = 10;
            const baseShare = 1000000;
            const baseUsd = 20000;
            
            const randomFactor = 1 + (Math.random() * 0.1 - 0.05); // -5% to +5%
            const growthFactor = 1 + (i / dayCount * 0.2); // 0% to 20% growth over time
            
            trends.push({
              date,
              ethBalance: baseEth * randomFactor * growthFactor,
              shareTokenSupply: baseShare * (1 + i / dayCount * 0.05), // 缓慢增长
              treasuryValueUSD: baseUsd * randomFactor * growthFactor
            });
          }
          
          return trends;
        };
        
        const mockAssetTrends = generateAssetTrends();
        
        // 成员增长
        const generateMembershipGrowth = () => {
          const growth: MembershipGrowth[] = [];
          const now = new Date();
          const dayCount = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365;
          
          let totalMembers = 50; // 起始成员数
          
          for (let i = dayCount - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            
            // 生成一些随机的新成员数
            const newMembers = Math.floor(Math.random() * 3); // 0-2 新成员每天
            totalMembers += newMembers;
            
            // 活跃投票者通常是总成员的一部分
            const activeVoters = Math.floor(totalMembers * (0.3 + Math.random() * 0.2)); // 30%-50% 活跃度
            
            growth.push({
              date,
              totalMembers,
              newMembers,
              activeVoters
            });
          }
          
          return growth;
        };
        
        const mockMembershipGrowth = generateMembershipGrowth();
        
        // 生成图表数据
        
        // 提案状态饼图
        const proposalStatusChart: ChartSeries[] = [
          {
            name: '提案状态',
            data: [
              { x: '进行中', y: mockGovernanceStats.activeProposals },
              { x: '已执行', y: mockGovernanceStats.executedProposals },
              { x: '已取消', y: mockGovernanceStats.cancelledProposals }
            ],
            color: undefined // 使用默认颜色
          }
        ];
        
        // 投票率趋势图
        const voterTurnoutChart: ChartSeries[] = [
          {
            name: '投票率',
            data: mockVotingHistory.map(history => ({
              x: history.title,
              y: (history.forVotes + history.againstVotes + history.abstainVotes) / 
                 (history.quorum * 100) * 100 // 计算实际投票率
            })).reverse(),
            color: '#1890ff'
          }
        ];
        
        // 资产趋势图
        const assetTrendChart: ChartSeries[] = [
          {
            name: 'ETH余额',
            data: mockAssetTrends.map(trend => ({
              x: trend.date.toLocaleDateString(),
              y: trend.ethBalance
            })),
            color: '#722ed1'
          },
          {
            name: '金库价值(USD)',
            data: mockAssetTrends.map(trend => ({
              x: trend.date.toLocaleDateString(),
              y: trend.treasuryValueUSD
            })),
            color: '#52c41a'
          }
        ];
        
        // 成员增长图
        const memberGrowthChart: ChartSeries[] = [
          {
            name: '总成员数',
            data: mockMembershipGrowth.map(growth => ({
              x: growth.date.toLocaleDateString(),
              y: growth.totalMembers
            })),
            color: '#1890ff'
          },
          {
            name: '活跃投票者',
            data: mockMembershipGrowth.map(growth => ({
              x: growth.date.toLocaleDateString(),
              y: growth.activeVoters
            })),
            color: '#fa8c16'
          }
        ];
        
        // 组合所有数据
        const mockDashboardData: DashboardData = {
          governanceStats: mockGovernanceStats,
          recentVotingHistory: mockVotingHistory,
          assetTrends: mockAssetTrends,
          membershipGrowth: mockMembershipGrowth,
          proposalStatusChart,
          voterTurnoutChart,
          assetTrendChart,
          memberGrowthChart
        };
        
        setDashboardData(mockDashboardData);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [timeRange]);

  // 更新时间范围
  const updateTimeRange = (range: 'week' | 'month' | 'year') => {
    setTimeRange(range);
  };

  return {
    dashboardData,
    loading,
    timeRange,
    updateTimeRange
  };
}
