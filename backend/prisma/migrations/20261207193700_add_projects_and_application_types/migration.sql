-- CreateEnum
CREATE TYPE "OAuthApplicationType" AS ENUM ('WEB', 'ANDROID', 'IOS', 'CHROME_EXTENSION', 'DESKTOP', 'TV_LIMITED_INPUT');

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" VARCHAR(99) NOT NULL,
    "appName" VARCHAR(99),
    "supportEmail" VARCHAR(120),
    "developerEmail" VARCHAR(120),
    "logo" TEXT,
    "homePageUrl" VARCHAR(255),
    "privacyPolicyUrl" VARCHAR(255),
    "termsUrl" VARCHAR(255),
    "domain" VARCHAR(255) NOT NULL DEFAULT 'localhost',
    "domainStatus" "DomainStatus" NOT NULL DEFAULT 'PENDING',
    "domainVerificationToken" VARCHAR(255),
    "domainVerificationMethod" VARCHAR(30) NOT NULL DEFAULT 'DNS_TXT',
    "domainVerifiedAt" TIMESTAMP(3),
    "environment" "OAuthClientEnvironment" NOT NULL DEFAULT 'development',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "OAuthClient"
ADD COLUMN "projectId" TEXT,
ADD COLUMN "applicationType" "OAuthApplicationType" NOT NULL DEFAULT 'WEB',
ADD COLUMN "javascriptOrigins" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "Project_userId_idx" ON "Project"("userId");

-- CreateIndex
CREATE INDEX "Project_domain_idx" ON "Project"("domain");

-- CreateIndex
CREATE INDEX "OAuthClient_projectId_idx" ON "OAuthClient"("projectId");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OAuthClient" ADD CONSTRAINT "OAuthClient_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
