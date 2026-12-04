-- CreateTable
CREATE TABLE "BuilderOwner" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "displayName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderOwner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderGoogleToken" (
    "ownerId" TEXT NOT NULL,
    "refreshTokenEnc" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuilderGoogleToken_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "BuilderPreview" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "templateKey" TEXT NOT NULL,
    "generated" JSONB NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "createdIpHash" TEXT NOT NULL,
    "utm" JSONB,
    "claimedSiteId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderPreview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderSite" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "verifiedBy" TEXT NOT NULL,
    "publishedVersionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuilderSite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderSiteVersion" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "document" JSONB NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderSiteVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderAsset" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "alt" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderDomain" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderDomain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderLead" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "message" TEXT NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderLead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuilderCache" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuilderCache_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "BuilderEvent" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT '',
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BuilderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BuilderPreview_token_key" ON "BuilderPreview"("token");

-- CreateIndex
CREATE UNIQUE INDEX "BuilderPreview_claimedSiteId_key" ON "BuilderPreview"("claimedSiteId");

-- CreateIndex
CREATE INDEX "BuilderPreview_placeId_idx" ON "BuilderPreview"("placeId");

-- CreateIndex
CREATE INDEX "BuilderPreview_expiresAt_idx" ON "BuilderPreview"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "BuilderSite_slug_key" ON "BuilderSite"("slug");

-- CreateIndex
CREATE INDEX "BuilderSite_ownerId_idx" ON "BuilderSite"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "BuilderSite_placeId_ownerId_key" ON "BuilderSite"("placeId", "ownerId");

-- CreateIndex
CREATE INDEX "BuilderSiteVersion_siteId_createdAt_idx" ON "BuilderSiteVersion"("siteId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BuilderAsset_url_key" ON "BuilderAsset"("url");

-- CreateIndex
CREATE INDEX "BuilderAsset_siteId_idx" ON "BuilderAsset"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "BuilderDomain_host_key" ON "BuilderDomain"("host");

-- CreateIndex
CREATE INDEX "BuilderLead_siteId_createdAt_idx" ON "BuilderLead"("siteId", "createdAt");

-- CreateIndex
CREATE INDEX "BuilderCache_expiresAt_idx" ON "BuilderCache"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "BuilderEvent_day_event_source_key" ON "BuilderEvent"("day", "event", "source");

-- AddForeignKey
ALTER TABLE "BuilderGoogleToken" ADD CONSTRAINT "BuilderGoogleToken_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "BuilderOwner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderSite" ADD CONSTRAINT "BuilderSite_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "BuilderOwner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderSiteVersion" ADD CONSTRAINT "BuilderSiteVersion_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "BuilderSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderAsset" ADD CONSTRAINT "BuilderAsset_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "BuilderSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderDomain" ADD CONSTRAINT "BuilderDomain_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "BuilderSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderLead" ADD CONSTRAINT "BuilderLead_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "BuilderSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

