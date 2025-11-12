/**
 * FFIEC Data Integration Component
 *
 * Displays Federal Financial Institutions Examination Council (FFIEC) data:
 * - Community Reinvestment Act (CRA) performance ratings
 * - Bank lending patterns (home mortgage, small business)
 * - Institution search and comparison
 * - Assessment area analysis
 *
 * Features:
 * - Real API integration with FFIEC service
 * - Institution search by location
 * - CRA rating visualization
 * - Lending data breakdown
 * - Loading states and error handling
 *
 * Author: Arciteq Team
 * Version: 1.0.0
 * Session: 8
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import { Loader2, AlertCircle, RefreshCw, Building2, DollarSign, TrendingUp, Search, Check, Info, Home, Briefcase } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// CRA rating colors
const CRA_RATING_COLORS = {
  'Outstanding': 'bg-green-100 text-green-800 border-green-300',
  'Satisfactory': 'bg-blue-100 text-blue-800 border-blue-300',
  'Needs to Improve': 'bg-yellow-100 text-yellow-800 border-yellow-300',
  'Substantial Noncompliance': 'bg-red-100 text-red-800 border-red-300'
};

function FFIECDataIntegration() {
  // Institution selection state
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [searchState, setSearchState] = useState('');
  const [searchCity, setSearchCity] = useState('');

  // Data state
  const [craData, setCraData] = useState(null);
  const [lendingData, setLendingData] = useState(null);
  const [assessmentArea, setAssessmentArea] = useState(null);

  // Loading state
  const [institutionsLoading, setInstitutionsLoading] = useState(false);
  const [craLoading, setCraLoading] = useState(false);
  const [lendingLoading, setLendingLoading] = useState(false);
  const [assessmentLoading, setAssessmentLoading] = useState(false);

  // Error state
  const [institutionsError, setInstitutionsError] = useState(null);
  const [craError, setCraError] = useState(null);
  const [lendingError, setLendingError] = useState(null);
  const [assessmentError, setAssessmentError] = useState(null);

  // Fetch institutions on mount
  useEffect(() => {
    fetchInstitutions();
  }, []);

  // Fetch data when institution changes
  useEffect(() => {
    if (selectedInstitution) {
      fetchCRAData();
      fetchLendingData();
      fetchAssessmentArea();
    }
  }, [selectedInstitution]);

  // Fetch all institutions
  const fetchInstitutions = async (state = '') => {
    setInstitutionsLoading(true);
    setInstitutionsError(null);

    try {
      const url = state
        ? `${API_BASE_URL}/api/ffiec/institutions?state=${state}`
        : `${API_BASE_URL}/api/ffiec/institutions`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setInstitutions(data.institutions || []);

      // Auto-select first institution if none selected
      if (!selectedInstitution && data.institutions && data.institutions.length > 0) {
        setSelectedInstitution(data.institutions[0].institution_id);
      }
    } catch (err) {
      setInstitutionsError(err.message);
      console.error('Error fetching institutions:', err);
    } finally {
      setInstitutionsLoading(false);
    }
  };

  // Search institutions by location
  const searchInstitutions = async () => {
    if (!searchState && !searchCity) {
      fetchInstitutions();
      return;
    }

    setInstitutionsLoading(true);
    setInstitutionsError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/ffiec/institutions/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: searchCity || undefined,
          state: searchState || undefined
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setInstitutions(data.institutions || []);
    } catch (err) {
      setInstitutionsError(err.message);
      console.error('Error searching institutions:', err);
    } finally {
      setInstitutionsLoading(false);
    }
  };

  // Fetch CRA data
  const fetchCRAData = async () => {
    if (!selectedInstitution) return;

    setCraLoading(true);
    setCraError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/ffiec/cra/${selectedInstitution}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setCraData(data);
    } catch (err) {
      setCraError(err.message);
      console.error('Error fetching CRA data:', err);
    } finally {
      setCraLoading(false);
    }
  };

  // Fetch lending data
  const fetchLendingData = async () => {
    if (!selectedInstitution) return;

    setLendingLoading(true);
    setLendingError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/ffiec/lending/${selectedInstitution}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setLendingData(data);
    } catch (err) {
      setLendingError(err.message);
      console.error('Error fetching lending data:', err);
    } finally {
      setLendingLoading(false);
    }
  };

  // Fetch assessment area data
  const fetchAssessmentArea = async () => {
    if (!selectedInstitution) return;

    setAssessmentLoading(true);
    setAssessmentError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/ffiec/assessment-area/${selectedInstitution}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setAssessmentArea(data);
    } catch (err) {
      setAssessmentError(err.message);
      console.error('Error fetching assessment area:', err);
    } finally {
      setAssessmentLoading(false);
    }
  };

  // Refresh all data
  const refreshAll = () => {
    fetchInstitutions();
    if (selectedInstitution) {
      fetchCRAData();
      fetchLendingData();
      fetchAssessmentArea();
    }
  };

  // Format numbers
  const formatNumber = (num) => {
    if (num === null || num === undefined) return 'N/A';
    return num.toLocaleString();
  };

  // Format currency
  const formatCurrency = (num) => {
    if (num === null || num === undefined) return 'N/A';
    return `$${num.toLocaleString()}`;
  };

  // Format percentage
  const formatPercent = (num) => {
    if (num === null || num === undefined) return 'N/A';
    return `${num.toFixed(1)}%`;
  };

  // Get selected institution details
  const selectedInst = institutions.find(i => i.institution_id === selectedInstitution);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-8 h-8 text-blue-600" />
            FFIEC Banking Data Integration
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Community Reinvestment Act (CRA) performance and lending data
          </p>
        </div>
        <Button onClick={refreshAll} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh All
        </Button>
      </div>

      {/* Institution Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Financial Institutions</CardTitle>
          <CardDescription>Find banks and credit unions by location</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="search-state">State</Label>
                <Input
                  id="search-state"
                  placeholder="e.g., CA, NY"
                  value={searchState}
                  onChange={(e) => setSearchState(e.target.value)}
                  maxLength={2}
                />
              </div>
              <div>
                <Label htmlFor="search-city">City</Label>
                <Input
                  id="search-city"
                  placeholder="e.g., New York"
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button onClick={searchInstitutions} className="w-full">
                  <Search className="w-4 h-4 mr-2" />
                  Search
                </Button>
              </div>
            </div>

            {institutionsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Loading institutions...</span>
              </div>
            ) : institutionsError ? (
              <div className="flex items-center gap-2 text-red-600 py-2">
                <AlertCircle className="w-5 h-5" />
                <span>Error: {institutionsError}</span>
              </div>
            ) : (
              <div>
                <Label htmlFor="institution-select">Select Institution ({institutions.length} found)</Label>
                <Select value={selectedInstitution} onValueChange={setSelectedInstitution}>
                  <SelectTrigger id="institution-select" className="w-full">
                    <SelectValue placeholder="Select a financial institution" />
                  </SelectTrigger>
                  <SelectContent>
                    {institutions.map((inst) => (
                      <SelectItem key={inst.institution_id} value={inst.institution_id}>
                        {inst.institution_name} - {inst.city}, {inst.state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Selected Institution Details */}
      {selectedInst && (
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedInst.institution_name}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedInst.city}, {selectedInst.state} • ID: {selectedInst.institution_id}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={CRA_RATING_COLORS[selectedInst.cra_rating] || 'bg-gray-100'}>
                  {selectedInst.cra_rating}
                </Badge>
                <Badge variant="outline">{selectedInst.asset_size} Institution</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Data Tabs */}
      {selectedInstitution && (
        <Tabs defaultValue="cra" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="cra">CRA Performance</TabsTrigger>
            <TabsTrigger value="lending">Lending Data</TabsTrigger>
            <TabsTrigger value="assessment">Assessment Areas</TabsTrigger>
          </TabsList>

          {/* CRA Performance Tab */}
          <TabsContent value="cra" className="space-y-4">
            {craLoading ? (
              <Card>
                <CardContent className="pt-12 pb-12 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="ml-3">Loading CRA data...</span>
                </CardContent>
              </Card>
            ) : craError ? (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="w-5 h-5" />
                    <span>Error: {craError}</span>
                  </div>
                </CardContent>
              </Card>
            ) : craData ? (
              <div className="space-y-4">
                {/* Data Source Indicator */}
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Year: <strong>{craData.year || 'N/A'}</strong>
                  </div>
                  {craData.source === 'mock_data' ? (
                    <div className="flex items-center gap-2 text-amber-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>Using mock data (configure FFIEC_DATA_PATH for real data)</span>
                    </div>
                  ) : (
                    <Badge variant="outline" className="bg-green-50 text-green-700">
                      <Check className="w-3 h-3 mr-1" />
                      Live Data
                    </Badge>
                  )}
                </div>

                {/* CRA Rating */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Overall CRA Rating</span>
                      <Badge className={`${CRA_RATING_COLORS[craData.cra_rating]} text-lg px-4 py-2`}>
                        {craData.cra_rating}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                </Card>

                {/* Assessment Areas */}
                {craData.assessment_areas && craData.assessment_areas.length > 0 && (
                  <div className="space-y-4">
                    {craData.assessment_areas.map((area, idx) => (
                      <Card key={idx}>
                        <CardHeader>
                          <CardTitle>{area.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          {/* Lending Performance */}
                          {area.lending && (
                            <div>
                              <h4 className="font-semibold mb-3 flex items-center gap-2">
                                <Home className="w-4 h-4" />
                                Lending Performance
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Home Mortgage */}
                                <Card className="bg-blue-50 dark:bg-blue-900/20">
                                  <CardHeader>
                                    <CardTitle className="text-base">Home Mortgage Loans</CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-2">
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                      <span className="text-gray-600">Low Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.home_mortgage.low_income)}</span>
                                      <span className="text-gray-600">Moderate Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.home_mortgage.moderate_income)}</span>
                                      <span className="text-gray-600">Middle Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.home_mortgage.middle_income)}</span>
                                      <span className="text-gray-600">Upper Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.home_mortgage.upper_income)}</span>
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Small Business */}
                                <Card className="bg-green-50 dark:bg-green-900/20">
                                  <CardHeader>
                                    <CardTitle className="text-base">Small Business Loans</CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-2">
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                      <span className="text-gray-600">Low Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.small_business.low_income)}</span>
                                      <span className="text-gray-600">Moderate Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.small_business.moderate_income)}</span>
                                      <span className="text-gray-600">Middle Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.small_business.middle_income)}</span>
                                      <span className="text-gray-600">Upper Income:</span>
                                      <span className="font-semibold">{formatNumber(area.lending.small_business.upper_income)}</span>
                                    </div>
                                  </CardContent>
                                </Card>
                              </div>
                            </div>
                          )}

                          {/* Investments */}
                          {area.investments && (
                            <div>
                              <h4 className="font-semibold mb-3 flex items-center gap-2">
                                <DollarSign className="w-4 h-4" />
                                Qualified Investments
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <Card>
                                  <CardContent className="pt-6 text-center">
                                    <div className="text-2xl font-bold text-blue-600">
                                      {formatCurrency(area.investments.qualified_investments)}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">Total Qualified</div>
                                  </CardContent>
                                </Card>
                                <Card>
                                  <CardContent className="pt-6 text-center">
                                    <div className="text-2xl font-bold text-green-600">
                                      {formatCurrency(area.investments.affordable_housing)}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">Affordable Housing</div>
                                  </CardContent>
                                </Card>
                                <Card>
                                  <CardContent className="pt-6 text-center">
                                    <div className="text-2xl font-bold text-purple-600">
                                      {formatCurrency(area.investments.community_services)}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">Community Services</div>
                                  </CardContent>
                                </Card>
                                <Card>
                                  <CardContent className="pt-6 text-center">
                                    <div className="text-2xl font-bold text-orange-600">
                                      {formatCurrency(area.investments.economic_development)}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">Economic Development</div>
                                  </CardContent>
                                </Card>
                              </div>
                            </div>
                          )}

                          {/* Services */}
                          {area.services && (
                            <div>
                              <h4 className="font-semibold mb-3 flex items-center gap-2">
                                <Building2 className="w-4 h-4" />
                                Branch & ATM Distribution
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base">Branch Locations</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                      <span className="text-gray-600">Low Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.branches.low_income)}</span>
                                      <span className="text-gray-600">Moderate Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.branches.moderate_income)}</span>
                                      <span className="text-gray-600">Middle Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.branches.middle_income)}</span>
                                      <span className="text-gray-600">Upper Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.branches.upper_income)}</span>
                                    </div>
                                  </CardContent>
                                </Card>
                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base">ATM Locations</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                      <span className="text-gray-600">Low Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.atms.low_income)}</span>
                                      <span className="text-gray-600">Moderate Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.atms.moderate_income)}</span>
                                      <span className="text-gray-600">Middle Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.atms.middle_income)}</span>
                                      <span className="text-gray-600">Upper Income:</span>
                                      <span className="font-semibold">{formatNumber(area.services.atms.upper_income)}</span>
                                    </div>
                                  </CardContent>
                                </Card>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </TabsContent>

          {/* Lending Data Tab */}
          <TabsContent value="lending" className="space-y-4">
            {lendingLoading ? (
              <Card>
                <CardContent className="pt-12 pb-12 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="ml-3">Loading lending data...</span>
                </CardContent>
              </Card>
            ) : lendingError ? (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="w-5 h-5" />
                    <span>Error: {lendingError}</span>
                  </div>
                </CardContent>
              </Card>
            ) : lendingData ? (
              <div className="space-y-4">
                {/* Data Source */}
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Year: <strong>{lendingData.year || 'N/A'}</strong>
                  </div>
                  {lendingData.source === 'mock_data' && (
                    <div className="flex items-center gap-2 text-amber-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>Using mock data</span>
                    </div>
                  )}
                </div>

                {/* Home Mortgage Lending */}
                {lendingData.home_mortgage && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Home className="w-5 h-5 text-blue-600" />
                        Home Mortgage Lending
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <Card className="bg-blue-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-blue-600">
                              {formatNumber(lendingData.home_mortgage.applications)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Applications</div>
                          </CardContent>
                        </Card>
                        <Card className="bg-green-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-green-600">
                              {formatNumber(lendingData.home_mortgage.originations)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Originations</div>
                          </CardContent>
                        </Card>
                        <Card className="bg-purple-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-purple-600">
                              {formatPercent(lendingData.home_mortgage.approval_rate)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Approval Rate</div>
                          </CardContent>
                        </Card>
                      </div>

                      {lendingData.home_mortgage.low_moderate_income && (
                        <Card className="bg-amber-50">
                          <CardHeader>
                            <CardTitle className="text-base">Low & Moderate Income Areas</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-3 gap-4 text-center">
                              <div>
                                <div className="text-xl font-semibold">
                                  {formatNumber(lendingData.home_mortgage.low_moderate_income.applications)}
                                </div>
                                <div className="text-sm text-gray-600">Applications</div>
                              </div>
                              <div>
                                <div className="text-xl font-semibold">
                                  {formatNumber(lendingData.home_mortgage.low_moderate_income.originations)}
                                </div>
                                <div className="text-sm text-gray-600">Originations</div>
                              </div>
                              <div>
                                <div className="text-xl font-semibold">
                                  {formatPercent(lendingData.home_mortgage.low_moderate_income.approval_rate)}
                                </div>
                                <div className="text-sm text-gray-600">Approval Rate</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Small Business Lending */}
                {lendingData.small_business && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-green-600" />
                        Small Business Lending
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <Card className="bg-blue-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-blue-600">
                              {formatNumber(lendingData.small_business.applications)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Applications</div>
                          </CardContent>
                        </Card>
                        <Card className="bg-green-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-green-600">
                              {formatNumber(lendingData.small_business.originations)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Originations</div>
                          </CardContent>
                        </Card>
                        <Card className="bg-purple-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-purple-600">
                              {formatPercent(lendingData.small_business.approval_rate)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Approval Rate</div>
                          </CardContent>
                        </Card>
                      </div>

                      {lendingData.small_business.low_moderate_income && (
                        <Card className="bg-amber-50">
                          <CardHeader>
                            <CardTitle className="text-base">Low & Moderate Income Areas</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-3 gap-4 text-center">
                              <div>
                                <div className="text-xl font-semibold">
                                  {formatNumber(lendingData.small_business.low_moderate_income.applications)}
                                </div>
                                <div className="text-sm text-gray-600">Applications</div>
                              </div>
                              <div>
                                <div className="text-xl font-semibold">
                                  {formatNumber(lendingData.small_business.low_moderate_income.originations)}
                                </div>
                                <div className="text-sm text-gray-600">Originations</div>
                              </div>
                              <div>
                                <div className="text-xl font-semibold">
                                  {formatPercent(lendingData.small_business.low_moderate_income.approval_rate)}
                                </div>
                                <div className="text-sm text-gray-600">Approval Rate</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Community Development */}
                {lendingData.community_development && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-purple-600" />
                        Community Development
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card className="bg-purple-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-3xl font-bold text-purple-600">
                              {formatNumber(lendingData.community_development.loans)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">CD Loans</div>
                          </CardContent>
                        </Card>
                        <Card className="bg-green-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-2xl font-bold text-green-600">
                              {formatCurrency(lendingData.community_development.amount)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Total Amount</div>
                          </CardContent>
                        </Card>
                        <Card className="bg-blue-50">
                          <CardContent className="pt-6 text-center">
                            <div className="text-2xl font-bold text-blue-600">
                              {formatCurrency(lendingData.community_development.qualified_investments)}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">Qualified Investments</div>
                          </CardContent>
                        </Card>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : null}
          </TabsContent>

          {/* Assessment Areas Tab */}
          <TabsContent value="assessment" className="space-y-4">
            {assessmentLoading ? (
              <Card>
                <CardContent className="pt-12 pb-12 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="ml-3">Loading assessment area data...</span>
                </CardContent>
              </Card>
            ) : assessmentError ? (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="w-5 h-5" />
                    <span>Error: {assessmentError}</span>
                  </div>
                </CardContent>
              </Card>
            ) : assessmentArea ? (
              <div className="space-y-4">
                <Card className="bg-blue-50">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <div className="font-semibold text-gray-900 mb-1">Assessment Areas</div>
                        <div className="text-sm text-gray-700">
                          Banks define assessment areas where they have a substantial physical presence.
                          CRA performance is evaluated based on lending, investment, and services within these areas.
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {assessmentArea.assessment_areas && assessmentArea.assessment_areas.map((area, idx) => (
                  <Card key={idx}>
                    <CardHeader>
                      <CardTitle>{area.name}</CardTitle>
                      <CardDescription>Assessment area for {assessmentArea.institution_name}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-600">
                        Detailed assessment area data including lending distribution, qualified investments,
                        and branch/ATM services across income levels.
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : null}
          </TabsContent>
        </Tabs>
      )}

      {/* About FFIEC */}
      <Card className="bg-gray-50 dark:bg-gray-800/50">
        <CardHeader>
          <CardTitle className="text-lg">About FFIEC Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
          <p>
            The Federal Financial Institutions Examination Council (FFIEC) oversees examination and reporting
            for financial institutions, including Community Reinvestment Act (CRA) performance.
          </p>
          <p>
            <strong>CRA Ratings:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><strong>Outstanding</strong>: Institution exceeds standards</li>
            <li><strong>Satisfactory</strong>: Institution meets standards</li>
            <li><strong>Needs to Improve</strong>: Institution has deficiencies</li>
            <li><strong>Substantial Noncompliance</strong>: Institution fails to meet standards</li>
          </ul>
          <p>
            <strong>Configuration:</strong> To access real FFIEC data files, configure FFIEC_DATA_PATH
            in the backend .env file. Without data files, the system uses mock data for development.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default FFIECDataIntegration;
