-- CreateEnum
CREATE TYPE "BallotChoice" AS ENUM ('FOR', 'AGAINST');

-- AlterTable
ALTER TABLE "Ballot" ADD COLUMN     "choice" "BallotChoice";
