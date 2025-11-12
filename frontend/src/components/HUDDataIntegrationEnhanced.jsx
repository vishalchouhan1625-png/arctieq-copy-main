import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Building2, DollarSign, MapPin, Users, TrendingUp, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// State and county mappings for popular metros
const METRO_AREAS = {
  'Los Angeles, CA': { state: 'CA', county: 'Los Angeles', zip: '90001' },
  'Oakland, CA': { state: 'CA', county: 'Alameda', zip: '94601' },
  'Portland, OR': { state: 'OR', county: 'Multnomah', zip: '97201' },
  'Seattle, WA': { state: 'WA', county: 'King', zip: '98101' },
  'Detroit, MI': { state: 'MI', county: 'Wayne', zip: '48201' },
  'Atlanta, GA': { state: 'GA', county: 'Fulton', zip: '30303' }
};

function HUDDataIntegrationEnhanced() {
  const [selectedLocation, setSelectedLocation] = useState('Los Angeles, CA');
  const [selectedIncomePct, setSelectedIncomePct] = useState('60');
  const [householdSize, setHouseholdSize] = useState('2');
  const [bedroomCount, setBedroomCount] = useState('2');
  const [activeTab, setActiveTab] = useState('income');
  const [year, setYear] = useState('2024');

  // API Data States
  const [incomeLimitData, setIncomeLimitData] = useState(null);
  const [fmrData, setFmrData] = useState(null);
  const [lihtcProjects, setLihtcProjects] = useState([]);

  // Loading States
  const [incomeLoading, setIncomeLoading] = useState(false);
  const [fmrLoading, setFmrLoading] = useState(false);
  const [projectsLoading, setProjectsLoading] = useState(false);

  // Error States
  const [incomeError, setIncomeError] = useState(null);
  const [fmrError, setFmrError] = useState(null);
  const [projectsError, setProjectsError] = useState(null);

  const currentMetro = METRO_AREAS[selectedLocation];

  // Fetch Income Limits
  const fetchIncomeLimits = async () => {
    setIncomeLoading(true);
    setIncomeError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/hud/income-limits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          state: currentMetro.state,
          county: currentMetro.county,
          year: parseInt(year)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch income limits');
      }

      const data = await response.json();
      setIncomeLimitData(data);
    } catch (err) {
      console.error('Income limits error:', err);
      setIncomeError(err.message);
    } finally {
      setIncomeLoading(false);
    }
  };

  // Fetch Fair Market Rents
  const fetchFMR = async () => {
    setFmrLoading(true);
    setFmrError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/hud/fair-market-rents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          zip_code: currentMetro.zip,
          year: parseInt(year)
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch FMR data');
      }

      const data = await response.json();
      setFmrData(data);
    } catch (err) {
      console.error('FMR error:', err);
      setFmrError(err.message);
    } finally {
      setFmrLoading(false);
    }
  };

  // Fetch LIHTC Projects
  const fetchLIHTCProjects = async () => {
    setProjectsLoading(true);
    setProjectsError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/hud/lihtc-projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          state: currentMetro.state,
          city: currentMetro.county
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch LIHTC projects');
      }

      const data = await response.json();
      setLihtcProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('LIHTC projects error:', err);
      setProjectsError(err.message);
    } finally {
      setProjectsLoading(false);
    }
  };

  // Fetch data when location or year changes
  useEffect(() => {
    fetchIncomeLimits();
    fetchFMR();
    fetchLIHTCProjects();
  }, [selectedLocation, year]);

  // Calculate income limits for display
  const getIncomeLimitForHousehold = () => {
    if (!incomeLimitData || !incomeLimitData.limits) return 0;

    // Map percentages to income limit categories
    const categoryMap = {
      '30': 'extremely_low',
      '50': 'very_low',
      '60': 'low',
      '80': 'low' // Note: 80% AMI often uses "low" category
    };

    const category = categoryMap[selectedIncomePct] || 'low';
    const householdKey = `${householdSize}_person`;

    return incomeLimitData.limits[householdKey]?.[category] || 0;
  };

  // Calculate rent limit (30% of income / 12 months)
  const getRentLimit = () => {
    const income = getIncomeLimitForHousehold();
    return Math.floor((income * 0.30) / 12);
  };

  const refreshAllData = () => {
    fetchIncomeLimits();
    fetchFMR();
    fetchLIHTCProjects();
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          HUD Data Integration
        </h2>
        <p className="text-slate-600 dark:text-slate-400">
          Real-time access to HUD income limits, rent limits, and comparable LIHTC project data
          for comprehensive market analysis and application preparation.
        </p>
      </div>

      {/* Location Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              <span>Select Location</span>
            </div>
            <Button variant="outline" size="sm" onClick={refreshAllData}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Data
            </Button>
          </CardTitle>
          <CardDescription>Choose a metropolitan area to view HUD data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Metropolitan Area</Label>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(METRO_AREAS).map(metro => (
                    <SelectItem key={metro} value={metro}>{metro}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>County</Label>
              <Input
                value={currentMetro.county}
                readOnly
                className="bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div className="space-y-2">
              <Label>Data Year</Label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2023">2023</SelectItem>
                  <SelectItem value="2022">2022</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Data Source Indicator */}
          {incomeLimitData && (
            <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center space-x-2">
                {incomeLimitData.source === 'mock_data' ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    <span>Using mock data (configure HUD_API_KEY for real data)</span>
                  </>
                ) : (
                  <>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      Live Data
                    </Badge>
                    <span>Data from HUD API</span>
                  </>
                )}
              </div>
              {incomeLimitData.note && (
                <span className="italic">{incomeLimitData.note}</span>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="income">Income Limits</TabsTrigger>
          <TabsTrigger value="rent">Rent Limits</TabsTrigger>
          <TabsTrigger value="comparables">Comparable Projects</TabsTrigger>
        </TabsList>

        {/* Income Limits Tab */}
        <TabsContent value="income" className="space-y-6">
          {incomeLoading ? (
            <Card>
              <CardContent className="pt-12 pb-12 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-3 text-slate-600 dark:text-slate-400">Loading income limits...</span>
              </CardContent>
            </Card>
          ) : incomeError ? (
            <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span>Error: {incomeError}</span>
                </div>
              </CardContent>
            </Card>
          ) : incomeLimitData ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <span>Income Limits by AMI Percentage</span>
                </CardTitle>
                <CardDescription>
                  Maximum income limits for {selectedLocation} (Median Income: ${incomeLimitData.median_income?.toLocaleString() || 'N/A'})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Target Income Level</Label>
                    <Select value={selectedIncomePct} onValueChange={setSelectedIncomePct}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="30">30% AMI (Extremely Low)</SelectItem>
                        <SelectItem value="50">50% AMI (Very Low)</SelectItem>
                        <SelectItem value="60">60% AMI (Low)</SelectItem>
                        <SelectItem value="80">80% AMI (Moderate)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Household Size</Label>
                    <Select value={householdSize} onValueChange={setHouseholdSize}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 Person</SelectItem>
                        <SelectItem value="2">2 Persons</SelectItem>
                        <SelectItem value="3">3 Persons</SelectItem>
                        <SelectItem value="4">4 Persons</SelectItem>
                        <SelectItem value="5">5 Persons</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                        Maximum Annual Income
                      </div>
                      <div className="text-4xl font-bold text-green-900 dark:text-green-100">
                        ${getIncomeLimitForHousehold().toLocaleString()}
                      </div>
                      <div className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                        {selectedIncomePct}% AMI • {householdSize} Person{householdSize > 1 ? 's' : ''}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    All Household Sizes:
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {['1', '2', '3', '4', '5'].map(size => (
                      <Card key={size} className={size === householdSize ? 'border-2 border-green-500' : ''}>
                        <CardContent className="pt-4 text-center">
                          <Users className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                          <div className="text-xs text-slate-600 dark:text-slate-400">
                            {size} Person{size > 1 ? 's' : ''}
                          </div>
                          <div className="text-lg font-bold text-slate-900 dark:text-white">
                            ${incomeLimitData.limits[`${size}_person`]?.[selectedIncomePct === '30' ? 'extremely_low' : selectedIncomePct === '50' ? 'very_low' : 'low']?.toLocaleString() || 'N/A'}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        {/* Rent Limits Tab */}
        <TabsContent value="rent" className="space-y-6">
          {fmrLoading ? (
            <Card>
              <CardContent className="pt-12 pb-12 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-3 text-slate-600 dark:text-slate-400">Loading rent limits...</span>
              </CardContent>
            </Card>
          ) : fmrError ? (
            <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span>Error: {fmrError}</span>
                </div>
              </CardContent>
            </Card>
          ) : fmrData ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <span>Fair Market Rents by Unit Type</span>
                </CardTitle>
                <CardDescription>
                  Fair Market Rents for {fmrData.metro_area || selectedLocation} (ZIP: {fmrData.zip_code})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <Label>Unit Type</Label>
                  <Select value={bedroomCount} onValueChange={setBedroomCount}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Studio</SelectItem>
                      <SelectItem value="1">1 Bedroom</SelectItem>
                      <SelectItem value="2">2 Bedrooms</SelectItem>
                      <SelectItem value="3">3 Bedrooms</SelectItem>
                      <SelectItem value="4">4 Bedrooms</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                        Fair Market Rent
                      </div>
                      <div className="text-4xl font-bold text-blue-900 dark:text-blue-100">
                        ${fmrData.fmr[`${bedroomCount}_bedroom`]?.toLocaleString() || 'N/A'}
                      </div>
                      <div className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                        {bedroomCount === '0' ? 'Studio' : `${bedroomCount} Bedroom${bedroomCount > 1 ? 's' : ''}`}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="mt-6">
                  <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                    All Unit Types:
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {['0', '1', '2', '3', '4'].map(type => (
                      <Card key={type} className={type === bedroomCount ? 'border-2 border-blue-500' : ''}>
                        <CardContent className="pt-4 text-center">
                          <Building2 className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                          <div className="text-xs text-slate-600 dark:text-slate-400">
                            {type === '0' ? 'Studio' : `${type}BR`}
                          </div>
                          <div className="text-lg font-bold text-slate-900 dark:text-white">
                            ${fmrData.fmr[`${type}_bedroom`]?.toLocaleString() || 'N/A'}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        {/* LIHTC Projects Tab */}
        <TabsContent value="comparables" className="space-y-6">
          {projectsLoading ? (
            <Card>
              <CardContent className="pt-12 pb-12 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                <span className="ml-3 text-slate-600 dark:text-slate-400">Loading LIHTC projects...</span>
              </CardContent>
            </Card>
          ) : projectsError ? (
            <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span>Error: {projectsError}</span>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                  <span>Comparable LIHTC Projects</span>
                </CardTitle>
                <CardDescription>
                  LIHTC projects in {selectedLocation} ({lihtcProjects.length} found)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {lihtcProjects.length === 0 ? (
                  <div className="text-center py-8 text-slate-600 dark:text-slate-400">
                    No LIHTC projects found for this location
                  </div>
                ) : (
                  <div className="space-y-4">
                    {lihtcProjects.map((project, index) => (
                      <Card key={index} className="bg-slate-50 dark:bg-slate-800/50">
                        <CardContent className="pt-6">
                          <h4 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                            {project.project_name || project.name}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Units:</span>
                              <span className="ml-2 font-medium">{project.units || project.low_income_units}</span>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Year:</span>
                              <span className="ml-2 font-medium">{project.year_allocated || project.placed_in_service || project.year}</span>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Owner:</span>
                              <span className="ml-2 font-medium text-xs">{project.owner || project.developer}</span>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Address:</span>
                              <span className="ml-2 font-medium text-xs">{project.address || 'N/A'}</span>
                            </div>
                          </div>
                          {project.source && (
                            <Badge variant="outline" className="mt-2">
                              Source: {project.source}
                            </Badge>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <div className="text-xs text-slate-500 dark:text-slate-400 text-center space-y-1">
        <p>
          Data Source: HUD API FY{year} Income & Rent Limits
        </p>
        {incomeLimitData?.source === 'mock_data' && (
          <p className="text-amber-600">
            Currently using mock data. Configure HUD_API_KEY in backend for real-time data.
          </p>
        )}
      </div>
    </div>
  );
}

export default HUDDataIntegrationEnhanced;
