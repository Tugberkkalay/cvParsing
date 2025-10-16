import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Search, LayoutGrid, Table } from 'lucide-react';
import CandidateCard from './CandidateCard';
import CandidateDetail from './CandidateDetail';

// ---------- helpers ----------
const asArray = (v) => (Array.isArray(v) ? v : []);
const toStr = (v) => (v == null ? '' : String(v));
const scoreOf = (c) => {
  const s = c?.overallScore ?? c?.score ?? c?.score_detail?.score;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};
const expOf = (c) => {
  const n = Number(c?.experience ?? c?.experience_years ?? c?.years);
  return Number.isFinite(n) ? n : 0;
};
const updatedAtOf = (c) => {
  const d = new Date(c?.lastUpdate || c?.updated_at || c?.updatedAt || 0);
  return isNaN(d.getTime()) ? new Date(0) : d;
};

const CandidateList = () => {
  const { candidates, t } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('score');
  const [scoreRange, setScoreRange] = useState([0, 100]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [viewMode, setViewMode] = useState('card'); // 'card' | 'table'

  const filteredCandidates = useMemo(() => {
    const list = Array.isArray(candidates) ? candidates : [];
    const q = toStr(searchQuery).toLowerCase();

    const filtered = list.filter((c) => {
      const name = toStr(c?.name).toLowerCase();
      const title = toStr(c?.title).toLowerCase();
      const skills = asArray(c?.skills).map(toStr);

      const matchesSearch =
        !q ||
        name.includes(q) ||
        title.includes(q) ||
        skills.some((s) => s.toLowerCase().includes(q));

      const sc = scoreOf(c);
      const withinScore = sc >= (scoreRange?.[0] ?? 0) && sc <= (scoreRange?.[1] ?? 100);

      return matchesSearch && withinScore;
    });

    const sorted = filtered.sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return scoreOf(b) - scoreOf(a);
        case 'experience':
          return expOf(b) - expOf(a);
        case 'lastUpdate':
          return updatedAtOf(b) - updatedAtOf(a);
        default:
          return 0;
      }
    });

    return sorted;
  }, [candidates, searchQuery, scoreRange, sortBy]);

  if (selectedCandidate) {
    return (
      <CandidateDetail
        candidate={selectedCandidate}
        onBack={() => setSelectedCandidate(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <Card className="border-[#d2d2d7] dark:border-[#424245] shadow-sm bg-white dark:bg-[#2c2c2e]">
        <CardContent className="pt-6">
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#86868b]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="pl-10 h-12 text-base dark:bg-[#1d1d1f] dark:border-[#424245] focus:ring-2 focus:ring-[#0071e3] transition-all"
              />
            </div>

            {/* Filters Row */}
            <div className="flex flex-wrap gap-4 items-center">
              {/* Score Range */}
              <div className="flex-1 min-w-[200px] space-y-2">
                <label className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t('filterByScore')}: {scoreRange[0]} - {scoreRange[1]}
                </label>
                <Slider
                  value={scoreRange}
                  onValueChange={setScoreRange}
                  min={0}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>

              {/* Sort */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t('sortBy')}
                </label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[200px] dark:bg-[#1d1d1f] dark:border-[#424245]">
                    <SelectValue placeholder={t('sortBy')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="score">{t('sortByScore')}</SelectItem>
                    <SelectItem value="experience">{t('sortByExperience')}</SelectItem>
                    <SelectItem value="lastUpdate">{t('sortByLastUpdate')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* View Mode */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t('viewMode')}
                </label>
                <div className="flex gap-2">
                  <Button
                    variant={viewMode === 'card' ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setViewMode('card')}
                    className="transition-all"
                    aria-label="Card View"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'table' ? 'default' : 'outline'}
                    size="icon"
                    onClick={() => setViewMode('table')}
                    className="transition-all"
                    aria-label="Table View"
                  >
                    <Table className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Results Count */}
            <div className="flex items-center justify-between pt-2 border-t border-[#d2d2d7] dark:border-[#424245]">
              <p className="text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
                {filteredCandidates.length} {t('candidates')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* View: Card */}
      {viewMode === 'card' && (
        filteredCandidates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCandidates.map((c, idx) => (
              <CandidateCard
                key={c?.id || c?.email || idx}
                candidate={c}
                onClick={() => setSelectedCandidate(c)}
              />
            ))}
          </div>
        ) : (
          <Card className="border-[#d2d2d7] dark:border-[#424245] bg-white dark:bg-[#2c2c2e]">
            <CardContent className="py-16">
              <div className="text-center text-[#86868b] dark:text-[#a1a1a6]">
                <Search className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2 text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t('noMatchingCandidates')}
                </h3>
                <p className="text-sm">{t('adjustFilters')}</p>
              </div>
            </CardContent>
          </Card>
        )
      )}

      {/* View: Table */}
      {viewMode === 'table' && (
        <Card className="border-[#d2d2d7] dark:border-[#424245] bg-white dark:bg-[#2c2c2e] overflow-x-auto">
          <CardContent className="pt-6">
            {filteredCandidates.length ? (
              <table className="w-full text-sm">
                <thead className="text-left text-[#6e6e73] dark:text-[#a1a1a6]">
                  <tr className="border-b border-[#d2d2d7] dark:border-[#424245]">
                    <th className="py-2 px-3">{t('name')}</th>
                    <th className="py-2 px-3">{t('title')}</th>
                    <th className="py-2 px-3">{t('score')}</th>
                    <th className="py-2 px-3">{t('experience')}</th>
                    <th className="py-2 px-3">{t('location')}</th>
                    <th className="py-2 px-3">{t('skills')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidates.map((c, idx) => (
                    <tr
                      key={c?.id || c?.email || idx}
                      className="border-b border-[#ececee] dark:border-[#3a3a3c] hover:bg-[#f5f5f7] dark:hover:bg-[#3a3a3c] cursor-pointer"
                      onClick={() => setSelectedCandidate(c)}
                    >
                      <td className="py-2 px-3">{toStr(c?.name) || 'Aday'}</td>
                      <td className="py-2 px-3">{toStr(c?.title)}</td>
                      <td className="py-2 px-3">{Math.round(scoreOf(c))}</td>
                      <td className="py-2 px-3">{expOf(c)}</td>
                      <td className="py-2 px-3">{toStr(c?.location)}</td>
                      <td className="py-2 px-3">
                        {asArray(c?.skills).slice(0, 5).map(toStr).join(', ')}
                        {asArray(c?.skills).length > 5 ? ` +${asArray(c?.skills).length - 5}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-16 text-center text-[#86868b] dark:text-[#a1a1a6]">
                <Search className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2 text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t('noMatchingCandidates')}
                </h3>
                <p className="text-sm">{t('adjustFilters')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CandidateList;
