import { useEffect, useMemo, useState } from 'react';
import { SAMPLE_DATASETS } from './data/samples';
import { auditSettlements } from './engine/reconcile';
import type {
  AuditFinding,
  DiscrepancyCategory,
  MarketplaceChannel,
  ReconDataset,
} from './types/recon';
import { TopNav, type WorkbenchTab } from './components/TopNav';
import { MarginBridgeCard } from './components/MarginBridgeCard';
import { RecoveryStatementCard } from './components/RecoveryStatementCard';
import { DiscrepancyQueue } from './components/DiscrepancyQueue';
import { MatchInspector } from './components/MatchInspector';
import { ClaimPackContent, ClaimPackModal } from './components/ClaimPackView';
import { CsvUploadModal } from './components/CsvUploadModal';

export default function App() {
  const [datasets, setDatasets] = useState<ReconDataset[]>(SAMPLE_DATASETS);
  const [activeDatasetId, setActiveDatasetId] = useState<string>(
    SAMPLE_DATASETS[0].id
  );
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('workbench');

  const [selectedChannel, setSelectedChannel] = useState<
    MarketplaceChannel | 'all'
  >('all');
  const [selectedCategory, setSelectedCategory] = useState<
    DiscrepancyCategory | 'all'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedFinding, setSelectedFinding] = useState<AuditFinding | null>(
    null
  );
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [claimModalChannel, setClaimModalChannel] =
    useState<MarketplaceChannel | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? datasets[0],
    [datasets, activeDatasetId]
  );

  const auditResult = useMemo(
    () =>
      auditSettlements(
        activeDataset.settlements,
        activeDataset.rateCard,
        activeDataset.grnLogs
      ),
    [activeDataset]
  );

  const filteredFindings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditResult.findings.filter((f) => {
      if (selectedChannel !== 'all' && f.channel !== selectedChannel) {
        return false;
      }
      if (selectedCategory !== 'all' && f.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay =
          `${f.orderId} ${f.sku} ${f.skuName} ${f.evidence}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [auditResult.findings, selectedChannel, selectedCategory, searchQuery]);

  // Keep the live 3-Way Match Inspector populated with a valid visible finding
  useEffect(() => {
    if (filteredFindings.length === 0) {
      if (selectedFinding !== null) setSelectedFinding(null);
      return;
    }
    if (
      !selectedFinding ||
      !filteredFindings.some((f) => f.id === selectedFinding.id)
    ) {
      setSelectedFinding(filteredFindings[0]);
    }
  }, [filteredFindings, selectedFinding]);

  const handleSelectDataset = (id: string) => {
    setActiveDatasetId(id);
    setSelectedChannel('all');
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedFinding(null);
  };

  const handleLoadCustomDataset = (customDataset: ReconDataset) => {
    setDatasets((prev) => {
      const base = prev.filter((d) => !d.id.startsWith('custom-csv-'));
      return [...base, customDataset];
    });
    setActiveDatasetId(customDataset.id);
    setSelectedChannel('all');
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedFinding(null);
    setActiveTab('workbench');
  };

  const handleOpenClaimPack = (channel?: MarketplaceChannel) => {
    setClaimModalChannel(channel ?? null);
    setIsClaimModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#18181B]">
      <TopNav
        datasets={datasets}
        activeDatasetId={activeDataset.id}
        onSelectDataset={handleSelectDataset}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCsvModal={() => setIsCsvModalOpen(true)}
        onExportClaimPack={() => handleOpenClaimPack()}
        findingsCount={auditResult.findings.length}
        claimPacksCount={auditResult.claimPacks.length}
      />

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'workbench' ? (
          <div className="space-y-5">
            {/* Top Band: 58% Margin Bridge / 42% Forensic Recovery Statement */}
            <div className="grid grid-cols-1 lg:grid-cols-[58fr_42fr] gap-5 items-stretch">
              <MarginBridgeCard
                channelBreakdown={auditResult.channelBreakdown}
                channels={activeDataset.channels}
                selectedChannel={selectedChannel}
                onSelectChannel={setSelectedChannel}
                summary={auditResult.summary}
              />

              <RecoveryStatementCard
                period={activeDataset.period}
                summary={auditResult.summary}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onOpenClaimPack={() => setActiveTab('claims')}
              />
            </div>

            {/* Bottom Band: 55% Discrepancy Queue / 45% Always-Visible 3-Way Match Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-5 items-start">
              <DiscrepancyQueue
                findings={filteredFindings}
                selectedChannel={selectedChannel}
                onSelectChannel={setSelectedChannel}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedFindingId={selectedFinding?.id ?? null}
                onSelectFinding={setSelectedFinding}
              />

              <MatchInspector
                finding={selectedFinding}
                dataset={activeDataset}
                onOpenClaimPack={(channel) => handleOpenClaimPack(channel)}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-[18px] font-medium text-[#18181B]">
                  Dispute Claim Packs
                </h1>
                <p className="text-[13px] text-[#57534E] mt-0.5">
                  Marketplace-ready CSV dispute packs and KAM escalation emails
                  for {activeDataset.brand} ({activeDataset.period})
                </p>
              </div>
            </div>
            <ClaimPackContent claimPacks={auditResult.claimPacks} />
          </div>
        )}
      </main>

      <ClaimPackModal
        isOpen={isClaimModalOpen}
        onClose={() => setIsClaimModalOpen(false)}
        claimPacks={auditResult.claimPacks}
        initialChannel={claimModalChannel}
      />

      <CsvUploadModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onLoadDataset={handleLoadCustomDataset}
      />
    </div>
  );
}
