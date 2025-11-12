import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Building2, DollarSign, MapPin, Users, TrendingUp, Loader2, AlertCircle } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Mock HUD data (in production, this would come from HUD API)
const INCOME_LIMITS = {
  'Portland, OR': {
    mfi: 89200,
    limits: {
      30: { 1: 21100, 2: 24100, 3: 27150, 4: 30150 },
      50: { 1: 35150, 2: 40150, 3: 45200, 4: 50200 },
      60: { 1: 42200, 2: 48200, 3: 54250, 4: 60250 },
      80: { 1: 56200, 2: 64250, 3: 72300, 4: 80300 }
    }
  },
  'Oakland, CA': {
    mfi: 114400,
    limits: {
      30: { 1: 27100, 2: 31000, 3: 34850, 4: 38700 },
      50: { 1: 45200, 2: 51650, 3: 58100, 4: 64550 },
      60: { 1: 54250, 2: 62000, 3: 69750, 4: 77450 },
      80: { 1: 72300, 2: 82600, 3: 93000, 4: 103300 }
    }
  },
  'Detroit, MI': {
    mfi: 76900,
    limits: {
      30: { 1: 18200, 2: 20800, 3: 23400, 4: 26000 },
      50: { 1: 30350, 2: 34700, 3: 39050, 4: 43350 },
      60: { 1: 36450, 2: 41650, 3: 46850, 4: 52050 },
      80: { 1: 48550, 2: 55500, 3: 62450, 4: 69350 }
    }
  }
};

const RENT_LIMITS = {
  'Portland, OR': {
    30: { studio: 527, 1: 565, 2: 678, 3: 783, 4: 874 },
    50: { studio: 878, 1: 941, 2: 1130, 3: 1305, 4: 1456 },
    60: { studio: 1055, 1: 1130, 2: 1356, 3: 1566, 4: 1748 },
    80: { studio: 1405, 1: 1506, 2: 1807, 3: 2088, 4: 2330 }
  },
  'Oakland, CA': {
    30: { studio: 677, 1: 726, 2: 871, 3: 1006, 4: 1123 },
    50: { studio: 1130, 1: 1210, 2: 1452, 3: 1677, 4: 1871 },
    60: { studio: 1356, 1: 1453, 2: 1743, 3: 2013, 4: 2246 },
    80: { studio: 1807, 1: 1937, 2: 2324, 3: 2684, 4: 2995 }
  },
  'Detroit, MI': {
    30: { studio: 455, 1: 488, 2: 585, 3: 676, 4: 755 },
    50: { studio: 758, 1: 812, 2: 975, 3: 1126, 4: 1257 },
    60: { studio: 911, 1: 976, 2: 1171, 3: 1353, 4: 1509 },
    80: { studio: 1213, 1: 1300, 2: 1560, 3: 1803, 4: 2012 }
  }
};

const COMPARABLE_PROJECTS = {
  'Portland, OR': [
    { name: 'Pearl District Apartments', units: 75, year: 2023, score: 0.85, developer: 'Community Housing Partners' },
    { name: 'Eastside Family Housing', units: 60, year: 2022, score: 0.78, developer: 'Nonprofit Housing Corp' },
    { name: 'Downtown Senior Living', units: 50, year: 2024, score: 0.92, developer: 'Urban Development LLC' }
  ],
  'Oakland, CA': [
    { name: 'West Oakland Commons', units: 80, year: 2023, score: 0.88, developer: 'Bay Area Housing Trust' },
    { name: 'Fruitvale Transit Village', units: 120, year: 2022, score: 0.95, developer: 'The Unity Council' },
    { name: 'Jack London Square Housing', units: 65, year: 2024, score: 0.82, developer: 'Oakland Housing Authority' }
  ],
  'Detroit, MI': [
    { name: 'Corktown Commons', units: 55, year: 2023, score: 0.76, developer: 'Detroit Housing Commission' },
    { name: 'Midtown Family Apartments', units: 70, year: 2022, score: 0.84, developer: 'Community Development Corp' },
    { name: 'Riverfront Senior Housing', units: 45, year: 2024, score: 0.79, developer: 'Michigan Housing Partners' }
  ]
};

function HUDDataIntegration() {
  const [selectedLocation, setSelectedLocation] = useState('Portland, OR');
  const [selectedIncomePct, setSelectedIncomePct] = useState('60');
  const [householdSize, setHouseholdSize] = useState('2');
  const [bedroomCount, setBedroomCount] = useState('1');
  const [activeTab, setActiveTab] = useState('income');

  const currentIncomeLimits = INCOME_LIMITS[selectedLocation];
  const currentRentLimits = RENT_LIMITS[selectedLocation];
  const comparableProjects = COMPARABLE_PROJECTS[selectedLocation];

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
          <CardTitle className="flex items-center space-x-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            <span>Select Location</span>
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
                  <SelectItem value="Portland, OR">Portland, OR</SelectItem>
                  <SelectItem value="Oakland, CA">Oakland, CA</SelectItem>
                  <SelectItem value="Detroit, MI">Detroit, MI</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Median Family Income (MFI)</Label>
              <Input
                value={`$${currentIncomeLimits.mfi.toLocaleString()}`}
                readOnly
                className="bg-slate-50"
              />
            </div>
            <div className="space-y-2">
              <Label>Data Year</Label>
              <Input value="2025" readOnly className="bg-slate-50" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="income">Income Limits</TabsTrigger>
          <TabsTrigger value="rent">Rent Limits</TabsTrigger>
          <TabsTrigger value="comparables">Comparable Projects</TabsTrigger>
        </TabsList>

        {/* Income Limits */}
        <TabsContent value="income" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                <span>Income Limits by AMI Percentage</span>
              </CardTitle>
              <CardDescription>
                Maximum income limits for {selectedLocation} by household size and AMI percentage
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
                      ${currentIncomeLimits.limits[selectedIncomePct][householdSize].toLocaleString()}
                    </div>
                    <div className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                      {selectedIncomePct}% AMI • {householdSize} Person{householdSize > 1 ? 's' : ''}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="mt-6">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  All Household Sizes at {selectedIncomePct}% AMI:
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(currentIncomeLimits.limits[selectedIncomePct]).map(([size, income]) => (
                    <Card key={size} className={size === householdSize ? 'border-2 border-green-500' : ''}>
                      <CardContent className="pt-4 text-center">
                        <Users className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {size} Person{size > 1 ? 's' : ''}
                        </div>
                        <div className="text-lg font-bold text-slate-900 dark:text-white">
                          ${income.toLocaleString()}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rent Limits */}
        <TabsContent value="rent" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <span>Rent Limits by Unit Type</span>
              </CardTitle>
              <CardDescription>
                Maximum gross rent limits for {selectedLocation} by bedroom count and AMI percentage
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
                      <SelectItem value="30">30% AMI</SelectItem>
                      <SelectItem value="50">50% AMI</SelectItem>
                      <SelectItem value="60">60% AMI</SelectItem>
                      <SelectItem value="80">80% AMI</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Unit Type</Label>
                  <Select value={bedroomCount} onValueChange={setBedroomCount}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="studio">Studio</SelectItem>
                      <SelectItem value="1">1 Bedroom</SelectItem>
                      <SelectItem value="2">2 Bedrooms</SelectItem>
                      <SelectItem value="3">3 Bedrooms</SelectItem>
                      <SelectItem value="4">4 Bedrooms</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                      Maximum Monthly Rent (Including Utilities)
                    </div>
                    <div className="text-4xl font-bold text-blue-900 dark:text-blue-100">
                      ${currentRentLimits[selectedIncomePct][bedroomCount].toLocaleString()}
                    </div>
                    <div className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                      {selectedIncomePct}% AMI •{' '}
                      {bedroomCount === 'studio' ? 'Studio' : `${bedroomCount} Bedroom${bedroomCount > 1 ? 's' : ''}`}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="mt-6">
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  All Unit Types at {selectedIncomePct}% AMI:
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {Object.entries(currentRentLimits[selectedIncomePct]).map(([type, rent]) => (
                    <Card key={type} className={type === bedroomCount ? 'border-2 border-blue-500' : ''}>
                      <CardContent className="pt-4 text-center">
                        <Building2 className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {type === 'studio' ? 'Studio' : `${type}BR`}
                        </div>
                        <div className="text-lg font-bold text-slate-900 dark:text-white">
                          ${rent.toLocaleString()}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Comparable Projects */}
        <TabsContent value="comparables" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <span>Comparable LIHTC Projects</span>
              </CardTitle>
              <CardDescription>
                Recently approved projects in {selectedLocation} for market comparison
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {comparableProjects.map((project, index) => (
                  <Card key={index} className="bg-slate-50 dark:bg-slate-800/50">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                            {project.name}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Units:</span>
                              <span className="ml-2 font-medium">{project.units}</span>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Year:</span>
                              <span className="ml-2 font-medium">{project.year}</span>
                            </div>
                            <div>
                              <span className="text-slate-600 dark:text-slate-400">Developer:</span>
                              <span className="ml-2 font-medium text-xs">{project.developer}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-slate-600 dark:text-slate-400">Approval Score:</span>
                              <Badge variant={project.score >= 0.9 ? 'default' : project.score >= 0.8 ? 'secondary' : 'outline'}>
                                {(project.score * 100).toFixed(0)}%
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-start space-x-3">
                <Building2 className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="text-sm text-slate-700 dark:text-slate-300">
                  <p className="font-semibold mb-1">Market Insights:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Average project size: {Math.round(comparableProjects.reduce((sum, p) => sum + p.units, 0) / comparableProjects.length)} units</li>
                    <li>Average approval score: {(comparableProjects.reduce((sum, p) => sum + p.score, 0) / comparableProjects.length * 100).toFixed(1)}%</li>
                    <li>Most recent approval: {Math.max(...comparableProjects.map(p => p.year))}</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <div className="text-xs text-slate-500 dark:text-slate-400 text-center space-y-1">
        <p>
          Data Source: HUD FY2025 Income & Rent Limits (simulated data for demonstration)
        </p>
        <p>
          In production, this would integrate with live HUD APIs for real-time data updates.
        </p>
      </div>
    </div>
  );
}

export default HUDDataIntegration;
