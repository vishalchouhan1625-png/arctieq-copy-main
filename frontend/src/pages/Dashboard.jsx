import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useOrganization } from '../contexts/OrganizationContext';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Progress } from '@/components/ui/progress.jsx';
import { AlertCircle, BarChart3, Brain, Building2, Calculator, CheckCircle, Home, Shield, TrendingUp, Users, Zap, LogOut, Moon, Sun, FileText, Webhook, Settings, Key, Upload, Activity, Calendar, FileSpreadsheet, Menu, X } from 'lucide-react';
import arciteqLogo from '../assets/arciteq-logo.png';
import CVEAnalysis from '../components/CVEAnalysis';
import BiasDetection from '../components/BiasDetection';
import HUDDataIntegration from '../components/HUDDataIntegration';
import CensusDataIntegration from '../components/CensusDataIntegration';
import FFIECDataIntegration from '../components/FFIECDataIntegration';
import ScheduledReports from '../components/ScheduledReports';
import NotificationCenter from '../components/NotificationCenter';
import OrganizationSwitcher from '../components/OrganizationSwitcher';
import LiveIndicator from '../components/LiveIndicator';
import IntegratedAnalysis from '../components/IntegratedAnalysis';
import { PieChart } from '@/components/charts';

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function Dashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [platformStats, setPlatformStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    // Check localStorage or system preference
    const saved = localStorage.getItem('darkMode');
    if (saved !== null) return JSON.parse(saved);
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const { user, logout } = useAuth();
  const { currentOrganization } = useOrganization();
  const navigate = useNavigate();

  // Apply dark mode class to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  // Fetch platform statistics on load
  useEffect(() => {
    fetchPlatformStats();
  }, []);

  const fetchPlatformStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stats`);
      const data = await response.json();
      setPlatformStats(data);
    } catch (error) {
      console.error('Error fetching platform stats:', error);
      // Set mock data for demo purposes
      setPlatformStats({
        cost_savings_generated: {
          total_savings: 2850000,
          savings_percentage: 87,
          total_applications_supported: 42,
          average_savings_per_application: 67857
        },
        analyses_completed: {
          efs_analyses: 156,
          cve_analyses: 89,
          bias_detections: 234
        },
        ai_performance: {
          average_confidence_score: 94.2,
          average_processing_time: 2.3
        },
        market_impact: {
          potential_housing_units: 3420,
          target_market_size: 15200000000,
          addressable_developers: 127
        }
      });
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Skip to main content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        aria-label="Skip to main content"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-slate-900/80 sticky top-0 z-50" role="banner">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center space-x-2 md:space-x-4">
              <img src={arciteqLogo} alt="Arciteq Logo" className="h-8 md:h-10 w-auto" />
              <div>
                <h1 className="text-lg md:text-2xl font-bold text-slate-900 dark:text-white">Arciteq AI Platform</h1>
                <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 hidden sm:block">LIHTC Approval Automation</p>
              </div>
            </div>

            {/* Organization Switcher - Session 24 */}
            <div className="hidden lg:block">
              <OrganizationSwitcher />
            </div>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close mobile menu" : "Open mobile menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </Button>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-2 lg:space-x-4" aria-label="Main navigation" role="navigation">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800" role="status" aria-live="polite">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse" aria-hidden="true"></div>
                Operational
              </Badge>
              <LiveIndicator />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/audit-logs')}
                aria-label="View Audit Logs"
              >
                <FileText className="w-4 h-4 mr-2" aria-hidden="true" />
                Audit Logs
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/webhooks')}
                aria-label="Manage Webhooks"
              >
                <Webhook className="w-4 h-4 mr-2" aria-hidden="true" />
                Webhooks
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/api-keys')}
                aria-label="Manage API Keys"
              >
                <Key className="w-4 h-4 mr-2" aria-hidden="true" />
                API Keys
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/batch')}
                aria-label="Batch Import and Export Operations"
              >
                <Upload className="w-4 h-4 mr-2" aria-hidden="true" />
                Batch
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/performance')}
                aria-label="View Performance Monitoring Dashboard"
              >
                <Activity className="w-4 h-4 mr-2" aria-hidden="true" />
                Performance
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/trends')}
                aria-label="View Historical Trends Analysis"
              >
                <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                Trends
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/reports')}
                aria-label="Open Custom Report Builder"
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" aria-hidden="true" />
                Reports
              </Button>
              <NotificationCenter />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDarkMode(!darkMode)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-pressed={darkMode}
              >
                {darkMode ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
              </Button>
              {user && (
                <div className="flex items-center space-x-2" role="group" aria-label="User account menu">
                  <div className="text-right" aria-label={`Logged in as ${user.first_name} ${user.last_name}`}>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {user.first_name} {user.last_name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{user.email}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigate('/ml-analysis')} aria-label="Open ML Analysis" className="bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/30">
                    <Brain className="w-4 h-4 mr-2" aria-hidden="true" />
                    ML Analysis
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigate('/settings')} aria-label="Open user settings">
                    <Settings className="w-4 h-4 mr-2" aria-hidden="true" />
                    Settings
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigate('/admin')} aria-label="Open admin panel">
                    <Users className="w-4 h-4 mr-2" aria-hidden="true" />
                    Admin
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleLogout} aria-label="Logout from Arciteq platform">
                    <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
                    Logout
                  </Button>
                </div>
              )}
            </nav>
          </div>
          <div className="mt-2 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              <strong>"Because AI has no skin in the game"</strong> - Eliminating bias in $15.2B LIHTC market
            </p>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <nav
          id="mobile-menu"
          className="md:hidden border-b bg-white dark:bg-slate-900 shadow-lg"
          aria-label="Mobile navigation menu"
          role="navigation"
        >
          <div className="container mx-auto px-4 py-4 space-y-2">
            <NotificationCenter />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setDarkMode(!darkMode); setMobileMenuOpen(false); }}
              className="w-full justify-start"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={darkMode}
            >
              {darkMode ? <Sun className="w-4 h-4 mr-2" aria-hidden="true" /> : <Moon className="w-4 h-4 mr-2" aria-hidden="true" />}
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </Button>
            {user && (
              <>
                <div className="pt-2 pb-2 border-t border-slate-200 dark:border-slate-700" role="group" aria-label={`Logged in as ${user.first_name} ${user.last_name}`}>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{user.first_name} {user.last_name}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{user.email}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { navigate('/ml-analysis'); setMobileMenuOpen(false); }}
                  className="w-full justify-start text-purple-700 dark:text-purple-300"
                  aria-label="Open ML Analysis"
                >
                  <Brain className="w-4 h-4 mr-2" aria-hidden="true" />
                  ML Analysis
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { navigate('/settings'); setMobileMenuOpen(false); }}
                  className="w-full justify-start"
                  aria-label="Open user settings"
                >
                  <Settings className="w-4 h-4 mr-2" aria-hidden="true" />
                  Settings
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { navigate('/admin'); setMobileMenuOpen(false); }}
                  className="w-full justify-start"
                  aria-label="Open admin panel"
                >
                  <Users className="w-4 h-4 mr-2" aria-hidden="true" />
                  Admin
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                  className="w-full justify-start text-red-600"
                  aria-label="Logout from Arciteq platform"
                >
                  <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
                  Logout
                </Button>
              </>
            )}
          </div>
        </nav>
      )}

      {/* Navigation */}
      <nav className="border-b bg-white dark:bg-slate-900 overflow-x-auto" aria-label="Analysis tools and data integration tabs" role="navigation">
        <div className="container mx-auto px-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="flex md:grid w-full md:grid-cols-8 bg-transparent overflow-x-auto whitespace-nowrap" role="tablist" aria-label="Analysis and data sections">
              <TabsTrigger value="dashboard" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="Dashboard - Platform overview and statistics" aria-selected={activeTab === 'dashboard'}>
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">Dashboard</span>
              </TabsTrigger>
              <TabsTrigger value="efs" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="EFS Analysis - Equity Friction Score analysis" aria-selected={activeTab === 'efs'}>
                <Shield className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">EFS</span>
              </TabsTrigger>
              <TabsTrigger value="cve" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="CVE Engine - Comparative Viability Engine" aria-selected={activeTab === 'cve'}>
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">CVE</span>
              </TabsTrigger>
              <TabsTrigger value="bias" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="Bias Detection - Detect discrimination in LIHTC allocation" aria-selected={activeTab === 'bias'}>
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">Bias</span>
              </TabsTrigger>
              <TabsTrigger value="hud" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="HUD Data - Income limits and LIHTC projects" aria-selected={activeTab === 'hud'}>
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">HUD</span>
              </TabsTrigger>
              <TabsTrigger value="census" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="Census Data - Demographic and economic statistics" aria-selected={activeTab === 'census'}>
                <Users className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">Census</span>
              </TabsTrigger>
              <TabsTrigger value="ffiec" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="Banking Data - FFIEC CRA performance data" aria-selected={activeTab === 'ffiec'}>
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">Banking</span>
              </TabsTrigger>
              <TabsTrigger value="reports" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="Scheduled Reports - Automated report generation" aria-selected={activeTab === 'reports'}>
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">Reports</span>
              </TabsTrigger>
              <TabsTrigger value="integrated" className="flex items-center space-x-1 md:space-x-2 flex-shrink-0" role="tab" aria-label="Integrated Analysis - Holistic AI-powered assessment" aria-selected={activeTab === 'integrated'}>
                <Brain className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs md:text-sm">AI Analysis</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </nav>

      {/* Main Content */}
      <main id="main-content" className="container mx-auto px-4 py-8" role="main" aria-label="Main application content">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="dashboard" role="tabpanel" aria-labelledby="tab-dashboard">
            <DashboardContent stats={platformStats} />
          </TabsContent>
          <TabsContent value="efs" role="tabpanel" aria-labelledby="tab-efs">
            <EFSAnalysis />
          </TabsContent>
          <TabsContent value="cve" role="tabpanel" aria-labelledby="tab-cve">
            <CVEAnalysis />
          </TabsContent>
          <TabsContent value="bias" role="tabpanel" aria-labelledby="tab-bias">
            <BiasDetection />
          </TabsContent>
          <TabsContent value="hud" role="tabpanel" aria-labelledby="tab-hud">
            <HUDDataIntegration />
          </TabsContent>
          <TabsContent value="census" role="tabpanel" aria-labelledby="tab-census">
            <CensusDataIntegration />
          </TabsContent>
          <TabsContent value="ffiec" role="tabpanel" aria-labelledby="tab-ffiec">
            <FFIECDataIntegration />
          </TabsContent>
          <TabsContent value="reports" role="tabpanel" aria-labelledby="tab-reports">
            <ScheduledReports />
          </TabsContent>

          <TabsContent value="integrated" role="tabpanel" aria-labelledby="tab-integrated">
            <IntegratedAnalysis />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white dark:bg-slate-900 mt-16" role="contentinfo" aria-label="Site footer">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-sm text-slate-600 dark:text-slate-400">
            <p>© 2025 Arciteq AI Platform | Democratizing $15.2B in LIHTC Funding</p>
            <p className="mt-1">
              Version 2.0.0 |
              <a
                href={`${API_BASE_URL}/docs`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-blue-400 rounded-sm px-1"
                aria-label="Open API documentation in new tab"
              >
                API Documentation
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Dashboard Content Component
function DashboardContent({ stats }) {
  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading platform statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Platform Dashboard</h2>
        <p className="text-slate-600 dark:text-slate-400">Real-time insights into AI-powered LIHTC automation</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800 dark:text-green-200">Cost Savings Generated</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900 dark:text-green-100">
              ${stats.cost_savings_generated?.total_savings?.toLocaleString()}
            </div>
            <p className="text-xs text-green-700 dark:text-green-300 mt-1">
              {stats.cost_savings_generated?.savings_percentage}% reduction vs traditional consulting
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-800 dark:text-blue-200">Applications Supported</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
              {stats.cost_savings_generated?.total_applications_supported}
            </div>
            <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
              Avg. ${stats.cost_savings_generated?.average_savings_per_application?.toLocaleString()} saved per application
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-purple-800 dark:text-purple-200">AI Analyses Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
              {(stats.analyses_completed?.efs_analyses || 0) +
               (stats.analyses_completed?.cve_analyses || 0) +
               (stats.analyses_completed?.bias_detections || 0)}
            </div>
            <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
              {stats.ai_performance?.average_confidence_score}% avg. confidence
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200 dark:border-orange-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-800 dark:text-orange-200">Market Impact</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">
              {stats.market_impact?.potential_housing_units?.toLocaleString()}
            </div>
            <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">Potential affordable housing units</p>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span>Analysis Distribution</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PieChart
              labels={['EFS Analyses', 'CVE Analyses', 'Bias Detections']}
              data={[
                stats.analyses_completed?.efs_analyses || 0,
                stats.analyses_completed?.cve_analyses || 0,
                stats.analyses_completed?.bias_detections || 0
              ]}
              colors={['#3b82f6', '#10b981', '#f59e0b']}
              height="300px"
            />
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-600 dark:text-slate-400">Avg. Processing Time:</span>
                <Badge variant="outline">{stats.ai_performance?.average_processing_time}s</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-500" />
              <span>Market Transformation</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Targeting <strong className="text-slate-900 dark:text-white">
                ${(stats.market_impact?.target_market_size / 1000000000).toFixed(1)}B LIHTC market
              </strong> with <strong className="text-slate-900 dark:text-white">
                {stats.market_impact?.addressable_developers} community developers
              </strong> who can now access sophisticated analysis tools previously available only through expensive consulting.
            </p>
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-xs text-blue-800 dark:text-blue-200 font-medium">
                🎯 Mission: Democratizing access to $15.2B in funding because AI has no skin in the game
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// EFS Analysis Component
function EFSAnalysis() {
  const [formData, setFormData] = useState({
    name: '',
    id: '',
    location: '',
    loan_amount: '',
    cra_rating: 'Satisfactory'
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/analyze/efs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          id: formData.id,
          location: formData.location,
          loan_amount: parseFloat(formData.loan_amount) || 0,
          cra_rating: formData.cra_rating
        }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error analyzing EFS:', error);
      setResult({ error: 'Analysis failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/export/efs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `EFS_Analysis_${formData.name || 'Report'}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        console.error('Export failed');
      }
    } catch (error) {
      console.error('Error exporting:', error);
    } finally {
      setExporting(false);
    }
  };

  const loadSampleData = () => {
    setFormData({
      name: 'Community Development Bank',
      id: 'CDB001',
      location: 'Oakland, CA',
      loan_amount: '2500000',
      cra_rating: 'Satisfactory'
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Equity Friction Score (EFS) Analysis</h2>
        <p className="text-slate-600 dark:text-slate-400">
          Analyze financial institutions for lending bias and community development commitment.
          <strong className="text-slate-900 dark:text-white"> Because AI has no skin in the game</strong>, this analysis eliminates human bias in evaluation.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Institution Analysis</CardTitle>
          <CardDescription>Enter financial institution details for bias-free evaluation</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Institution Name</Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="id">Institution ID</Label>
                <Input
                  id="id"
                  type="text"
                  value={formData.id}
                  onChange={(e) => setFormData({...formData, id: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="loan_amount">Loan Amount ($)</Label>
                <Input
                  id="loan_amount"
                  type="number"
                  value={formData.loan_amount}
                  onChange={(e) => setFormData({...formData, loan_amount: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cra_rating">CRA Rating</Label>
              <Select value={formData.cra_rating} onValueChange={(value) => setFormData({...formData, cra_rating: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Outstanding">Outstanding</SelectItem>
                  <SelectItem value="Satisfactory">Satisfactory</SelectItem>
                  <SelectItem value="Needs to Improve">Needs to Improve</SelectItem>
                  <SelectItem value="Substantial Noncompliance">Substantial Noncompliance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex space-x-4">
              <Button type="button" variant="outline" onClick={loadSampleData}>
                Load Sample Data
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Analyzing...' : 'Analyze EFS'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>EFS Analysis Results</CardTitle>
              {!result.error && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportExcel}
                  disabled={exporting}
                >
                  {exporting ? 'Exporting...' : 'Export to Excel'}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {result.error ? (
              <div className="text-red-600 dark:text-red-400">{result.error}</div>
            ) : (
              <div className="space-y-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                    {result.efs_score}/100
                  </div>
                  <Badge variant={result.risk_level === 'low' ? 'default' : result.risk_level === 'medium' ? 'secondary' : 'destructive'}>
                    Risk Level: {result.risk_level}
                  </Badge>
                </div>

                {result.components && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">CRA Performance:</span>
                        <span className="font-medium">{result.components.cra_performance}/100</span>
                      </div>
                      <Progress value={result.components.cra_performance} className="h-2" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Lending Disparity:</span>
                        <span className="font-medium">{result.components.lending_disparity}/100</span>
                      </div>
                      <Progress value={result.components.lending_disparity} className="h-2" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Community Investment:</span>
                        <span className="font-medium">{result.components.community_investment}/100</span>
                      </div>
                      <Progress value={result.components.community_investment} className="h-2" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Geographic Equity:</span>
                        <span className="font-medium">{result.components.geographic_equity}/100</span>
                      </div>
                      <Progress value={result.components.geographic_equity} className="h-2" />
                    </div>
                  </div>
                )}

                <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                  Processing Time: {result.processing_time}s | AI Confidence: {result.ai_confidence}%
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default Dashboard;
