import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';



export async function GET() {
  try {
    // 获取所有提案
    const proposals = await prisma.proposal.findMany({
      include: {
        shareSplit: true,
        votes: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(proposals);
  } catch (error) {
    console.error('Error fetching proposals:', error);
    return NextResponse.json(
      { error: 'Failed to fetch proposals' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {

    const data = await request.json();
    console.log('Received data:', data);
    const {
      title,
      description,
      proposalType,
      proposer,
      targets,
      values,
      signatures,
      calldatas,
      proposalId,
      shareSplitData,
      startBlock,
      endBlock
    } = data;

    // 创建基本提案
    const proposal = await prisma.proposal.create({
      data: {
        title,
        description,
        proposalType: proposalType as any,
        proposer,
        targets,
        values,
        signatures,
        calldatas,
        proposalId,
        startBlock,
        endBlock
      },
    });

    // 如果是Share分配比例提案，创建相关记录
    if (proposalType === 'SHARE_SPLIT' && shareSplitData) {
      await prisma.shareSplitProposal.create({
        data: {
          proposalId: proposal.id,
          members: shareSplitData.members,
          investors: shareSplitData.investors,
          market: shareSplitData.market,
          reserved: shareSplitData.reserved,
        },
      });
    }

    return NextResponse.json(proposal);
  } catch (error) {
    console.error('Error creating proposal:', error);
    return NextResponse.json(
      { error: 'Failed to create proposal' },
      { status: 500 }
    );
  }
}
