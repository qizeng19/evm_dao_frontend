import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const proposalId = params.id;

        const proposal = await prisma.proposal.findUnique({
            where: {
                id: proposalId
            },
            include: {
                shareSplit: true,
                votes: true,
            },
        });

        if (!proposal) {
            return NextResponse.json(
                { error: 'Proposal not found' },
                { status: 404 }
            );
        }

        return NextResponse.json(proposal);
    } catch (error) {
        console.error('Error fetching proposal:', error);
        return NextResponse.json(
            { error: 'Failed to fetch proposal' },
            { status: 500 }
        );
    }
}