-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUCCEEDED', 'EXECUTED', 'DEFEATED', 'CANCELED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ProposalType" AS ENUM ('GENERAL', 'SHARE_SPLIT', 'INVESTMENT_SETTINGS', 'MODULE_PAYMENT');

-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'PENDING',
    "proposalType" "ProposalType" NOT NULL,
    "proposer" TEXT NOT NULL,
    "targets" TEXT[],
    "values" TEXT[],
    "signatures" TEXT[],
    "calldatas" TEXT[],
    "startBlock" INTEGER,
    "endBlock" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "executedAt" TIMESTAMP(3),

    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShareSplitProposal" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "members" INTEGER NOT NULL,
    "investors" INTEGER NOT NULL,
    "market" INTEGER NOT NULL,
    "reserved" INTEGER NOT NULL,

    CONSTRAINT "ShareSplitProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vote" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "voter" TEXT NOT NULL,
    "support" BOOLEAN NOT NULL,
    "votes" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Proposal_proposalId_key" ON "Proposal"("proposalId");

-- CreateIndex
CREATE UNIQUE INDEX "ShareSplitProposal_proposalId_key" ON "ShareSplitProposal"("proposalId");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_proposalId_voter_key" ON "Vote"("proposalId", "voter");

-- AddForeignKey
ALTER TABLE "ShareSplitProposal" ADD CONSTRAINT "ShareSplitProposal_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
