/**
 * Census Data Integration Component
 *
 * Displays Census Bureau demographic data including:
 * - Poverty statistics by state/county
 * - Median household income
 * - Comprehensive demographic summaries
 *
 * Features:
 * - Real API integration with Census Bureau
 * - Loading states with spinners
 * - Error handling with user-friendly messages
 * - Data source indicators (mock vs live data)
 * - Auto-refresh on location changes
 * - Manual refresh button
 *
 * Author: Arciteq Team
 * Version: 1.0.0
 * Session: 7
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Loader2, AlertCircle, RefreshCw, Users, DollarSign, TrendingDown, Check, Info } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Major metro areas with state/county FIPS codes
const METRO_AREAS = {
  'Los Angeles County, CA': { state: '06', county: '037', stateName: 'California' },
  'Cook County, IL (Chicago)': { state: '17', county: '031', stateName: 'Illinois' },
  'Harris County, TX (Houston)': { state: '48', county: '201', stateName: 'Texas' },
  'Maricopa County, AZ (Phoenix)': { state: '04', county: '013', stateName: 'Arizona' },
  'San Diego County, CA': { state: '06', county: '073', stateName: 'California' },
  'Orange County, CA': { state: '06', county: '059', stateName: 'California' },
  'Miami-Dade County, FL': { state: '12', county: '086', stateName: 'Florida' },
  'Kings County, NY (Brooklyn)': { state: '36', county: '047', stateName: 'New York' },
  'Queens County, NY': { state: '36', county: '081', stateName: 'New York' },
  'Wayne County, MI (Detroit)': { state: '26', county: '163', stateName: 'Michigan' }
};

function CensusDataIntegration() {
  // Location state
  const [metroArea, setMetroArea] = useState('Los Angeles County, CA');
  const [currentMetro, setCurrentMetro] = useState(METRO_AREAS['Los Angeles County, CA']);

  // Data state
  const [povertyData, setPovertyData] = useState(null);
  const [incomeData, setIncomeData] = useState(null);
  const [demographicSummary, setDemographicSummary] = useState(null);

  // Loading state
  const [povertyLoading, setPovertyLoading] = useState(false);
  const [incomeLoading, setIncomeLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Error state
  const [povertyError, setPovertyError] = useState(null);
  const [incomeError, setIncomeError] = useState(null);
  const [summaryError, setSummaryError] = useState(null);

  // Update current metro when selection changes
  useEffect(() => {
    setCurrentMetro(METRO_AREAS[metroArea]);
  }, [metroArea]);

  // Fetch poverty data
  const fetchPovertyData = async () => {
    setPovertyLoading(true);
    setPovertyError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/census/poverty`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: currentMetro.state,
          county: currentMetro.county
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setPovertyData(data);
    } catch (err) {
      setPovertyError(err.message);
      console.error('Error fetching poverty data:', err);
    } finally {
      setPovertyLoading(false);
    }
  };

  // Fetch median income data
  const fetchIncomeData = async () => {
    setIncomeLoading(true);
    setIncomeError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/census/income`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: currentMetro.state,
          county: currentMetro.county
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setIncomeData(data);
    } catch (err) {
      setIncomeError(err.message);
      console.error('Error fetching income data:', err);
    } finally {
      setIncomeLoading(false);
    }
  };

  // Fetch demographic summary
  const fetchDemographicSummary = async () => {
    setSummaryLoading(true);
    setSummaryError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/census/demographic-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: currentMetro.state,
          county: currentMetro.county
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setDemographicSummary(data);
    } catch (err) {
      setSummaryError(err.message);
      console.error('Error fetching demographic summary:', err);
    } finally {
      setSummaryLoading(false);
    }
  };

  // Auto-refresh when metro area changes
  useEffect(() => {
    fetchPovertyData();
    fetchIncomeData();
    fetchDemographicSummary();
  }, [currentMetro]);

  // Manual refresh all data
  const refreshAll = () => {
    fetchPovertyData();
    fetchIncomeData();
    fetchDemographicSummary();
  };

  // Format numbers with commas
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

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Users className="w-8 h-8 text-blue-600" />
            Census Bureau Data Integration
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Access demographic and economic data from the U.S. Census Bureau
          </p>
        </div>
        <Button onClick={refreshAll} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh All
        </Button>
      </div>

      {/* Location Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Location</CardTitle>
          <CardDescription>Choose a metropolitan area to view Census data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="metro-select">Metropolitan Area</Label>
              <Select value={metroArea} onValueChange={setMetroArea}>
                <SelectTrigger id="metro-select" className="w-full">
                  <SelectValue placeholder="Select metro area" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(METRO_AREAS).map((area) => (
                    <SelectItem key={area} value={area}>
                      {area}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <strong>Selected:</strong> {metroArea} (State FIPS: {currentMetro.state}, County FIPS: {currentMetro.county})
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Poverty Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-red-600" />
            Poverty Statistics
          </CardTitle>
          <CardDescription>Population below poverty line</CardDescription>
        </CardHeader>
        <CardContent>
          {povertyLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-3 text-gray-600">Loading poverty data...</span>
            </div>
          ) : povertyError ? (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span>Error loading data: {povertyError}</span>
                </div>
              </CardContent>
            </Card>
          ) : povertyData ? (
            <div className="space-y-4">
              {/* Data Source Indicator */}
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Data Year: <strong>{povertyData.year || 'N/A'}</strong>
                </div>
                {povertyData.source === 'mock_data' ? (
                  <div className="flex items-center gap-2 text-amber-600 text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>Using mock data (configure CENSUS_API_KEY for real data)</span>
                  </div>
                ) : (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    <Check className="w-3 h-3 mr-1" />
                    Live Data
                  </Badge>
                )}
              </div>

              {/* Poverty Data Grid */}
              {povertyData.data && povertyData.data.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <Users className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                          {formatNumber(povertyData.data[0].total_population)}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Total Population</div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <TrendingDown className="w-8 h-8 mx-auto mb-2 text-red-600" />
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                          {formatNumber(povertyData.data[0].below_poverty)}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Below Poverty Line</div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-600">
                          {formatPercent(povertyData.data[0].poverty_rate)}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Poverty Rate</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No poverty data available for this location
                </div>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Median Income */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-green-600" />
            Median Household Income
          </CardTitle>
          <CardDescription>Average household income for the area</CardDescription>
        </CardHeader>
        <CardContent>
          {incomeLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-3 text-gray-600">Loading income data...</span>
            </div>
          ) : incomeError ? (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span>Error loading data: {incomeError}</span>
                </div>
              </CardContent>
            </Card>
          ) : incomeData ? (
            <div className="space-y-4">
              {/* Data Source Indicator */}
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Data Year: <strong>{incomeData.year || 'N/A'}</strong>
                </div>
                {incomeData.source === 'mock_data' ? (
                  <div className="flex items-center gap-2 text-amber-600 text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>Using mock data</span>
                  </div>
                ) : (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    <Check className="w-3 h-3 mr-1" />
                    Live Data
                  </Badge>
                )}
              </div>

              {/* Income Data */}
              {incomeData.data && incomeData.data.length > 0 ? (
                <Card className="bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <DollarSign className="w-12 h-12 mx-auto mb-4 text-green-600" />
                      <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                        {formatCurrency(incomeData.data[0].median_household_income)}
                      </div>
                      <div className="text-lg text-gray-600 dark:text-gray-400">
                        Median Household Income
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-500 mt-2">
                        {currentMetro.stateName} • {metroArea.split(',')[0]}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No income data available for this location
                </div>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Demographic Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-purple-600" />
            Comprehensive Demographic Summary
          </CardTitle>
          <CardDescription>Combined poverty and income data analysis</CardDescription>
        </CardHeader>
        <CardContent>
          {summaryLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-3 text-gray-600">Loading demographic summary...</span>
            </div>
          ) : summaryError ? (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span>Error loading data: {summaryError}</span>
                </div>
              </CardContent>
            </Card>
          ) : demographicSummary ? (
            <div className="space-y-4">
              {/* Data Source Indicator */}
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Data Year: <strong>{demographicSummary.year || 'N/A'}</strong>
                </div>
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                  Combined Data Sources
                </Badge>
              </div>

              {/* Summary Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Poverty Summary */}
                {demographicSummary.poverty && demographicSummary.poverty.data && demographicSummary.poverty.data.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Poverty Statistics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Population:</span>
                        <span className="font-semibold">{formatNumber(demographicSummary.poverty.data[0].total_population)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Below Poverty:</span>
                        <span className="font-semibold text-red-600">{formatNumber(demographicSummary.poverty.data[0].below_poverty)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Poverty Rate:</span>
                        <span className="font-semibold text-red-600">{formatPercent(demographicSummary.poverty.data[0].poverty_rate)}</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Income Summary */}
                {demographicSummary.income && demographicSummary.income.data && demographicSummary.income.data.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Income Statistics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Median Household Income:</span>
                        <span className="font-semibold text-green-600">{formatCurrency(demographicSummary.income.data[0].median_household_income)}</span>
                      </div>
                      <div className="pt-3 border-t">
                        <div className="text-sm text-gray-500">
                          Location: {currentMetro.stateName}, County FIPS {currentMetro.county}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Analysis Insight */}
              {demographicSummary.poverty && demographicSummary.income &&
               demographicSummary.poverty.data && demographicSummary.poverty.data.length > 0 &&
               demographicSummary.income.data && demographicSummary.income.data.length > 0 && (
                <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <div className="font-semibold text-gray-900 dark:text-white mb-2">Analysis Insight</div>
                        <div className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                          <p>
                            With a poverty rate of {formatPercent(demographicSummary.poverty.data[0].poverty_rate)}
                            and median household income of {formatCurrency(demographicSummary.income.data[0].median_household_income)},
                            this area shows {demographicSummary.poverty.data[0].poverty_rate > 15 ? 'significant' : 'moderate'} economic challenges.
                          </p>
                          <p className="mt-2">
                            Approximately {formatNumber(demographicSummary.poverty.data[0].below_poverty)} residents
                            ({formatPercent(demographicSummary.poverty.data[0].poverty_rate)}) live below the poverty line
                            out of a total population of {formatNumber(demographicSummary.poverty.data[0].total_population)}.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Usage Information */}
      <Card className="bg-gray-50 dark:bg-gray-800/50">
        <CardHeader>
          <CardTitle className="text-lg">About Census Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
          <p>
            This component integrates with the U.S. Census Bureau API to provide real-time demographic and economic data.
          </p>
          <p>
            <strong>Data Sources:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>American Community Survey (ACS) 5-year estimates</li>
            <li>Poverty statistics by state and county</li>
            <li>Median household income data</li>
            <li>Demographic summaries combining multiple data sources</li>
          </ul>
          <p>
            <strong>Configuration:</strong> To access real Census data, configure your CENSUS_API_KEY
            in the backend .env file. Without an API key, the system uses mock data for development purposes.
          </p>
          <p>
            <strong>FIPS Codes:</strong> Federal Information Processing Standards (FIPS) codes are used to
            uniquely identify states and counties. For example, California is state FIPS 06, and Los Angeles
            County is county FIPS 037.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default CensusDataIntegration;
