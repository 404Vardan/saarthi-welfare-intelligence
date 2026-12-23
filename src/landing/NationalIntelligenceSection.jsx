import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { POLICY_BASELINE, signed, signedCrore, simulatePolicy } from '../utils/policyModel';
import { 
  BarChart3, 
  MapPin, 
  Sliders, 
  Layers, 
  Users, 
  TrendingUp, 
  ShieldAlert, 
  ArrowRight,
  ExternalLink,
  Building,
  Activity
} from 'lucide-react';

/**
 * SECTION 07 — FROM CITIZEN INTELLIGENCE TO NWIS
 * "FROM CITIZEN INTELLIGENCE TO POLICY INTELLIGENCE."
 * 
 * Macro Architecture:
 * CITIZENS → DISTRICTS → SCHEMES → WELFARE GAPS → NATIONAL INSIGHTS
 * 
 * Capabilities:
 * - Welfare Coverage
 * - District Insights
 * - Welfare Gap Analysis
 * - Scheme Performance
 * - Population Analysis
 * - Policy Simulation
 * 
 * Described as platform capabilities / proposed intelligence architecture.
 */

const NWIS_CAPABILITIES = [
  {
    id: 'coverage',
    title: 'WELFARE COVERAGE',
    icon: Users,
    desc: 'Shows how many eligible people each scheme reaches.',
    metric: 'Who is reached'
  },
  {
    id: 'districts',
    title: 'DISTRICT INSIGHTS',
    icon: MapPin,
    desc: 'Compares districts so that outreach goes where it is needed.',
    metric: 'Compare places'
  },
  {
    id: 'gaps',
    title: 'WELFARE GAPS',
    icon: ShieldAlert,
    desc: 'Shows where people drop out between qualifying and being paid.',
    metric: 'Causes of drop-off'
  },
  {
    id: 'performance',
    title: 'SCHEME PERFORMANCE',
    icon: TrendingUp,
    desc: 'Compares spending, processing time and coverage across schemes.',
    metric: 'Speed and reach'
  },
  {
    id: 'simulation',
    title: 'POLICY SIMULATION',
    icon: Sliders,
    desc: 'Tests a change to the rules and estimates its cost.',
    metric: 'What if'
  }
];

export default function NationalIntelligenceSection() {
  const [selectedCap, setSelectedCap] = useState('simulation');
  
  // Interactive Policy Lab Simulation state
  const [incomeCeiling, setIncomeCeiling] = useState(250000);
  const result = simulatePolicy({ ...POLICY_BASELINE, incomeLimit: incomeCeiling });

  return (
    <section className="nwis-section-wrapper" id="government" aria-label="National Welfare Intelligence System (NWIS)">
      <div className="section-container">
        {/* Header */}
        <div className="section-header-centered">
          <div className="section-eyebrow">
            <span>FOR GOVERNMENT</span>
          </div>
          <h2 className="section-heading-primary">
            FROM CITIZEN INTELLIGENCE TO POLICY INTELLIGENCE.
          </h2>
          <p className="section-lead-paragraph">
            The government console shows how officials could find delivery gaps, compare districts and test a rule change before making it. It runs on sample data.
          </p>
        </div>

        {/* Macro Architecture Hierarchy Ribbon */}
        <div className="macro-hierarchy-ribbon">
          <div className="hierarchy-step">
            <span className="h-step-tag">LEVEL 01</span>
            <span className="h-step-name">CITIZENS</span>
          </div>
          <div className="h-arrow">──▶</div>

          <div className="hierarchy-step">
            <span className="h-step-tag">LEVEL 02</span>
            <span className="h-step-name">DISTRICTS</span>
          </div>
          <div className="h-arrow">──▶</div>

          <div className="hierarchy-step">
            <span className="h-step-tag">LEVEL 03</span>
            <span className="h-step-name">SCHEMES</span>
          </div>
          <div className="h-arrow">──▶</div>

          <div className="hierarchy-step">
            <span className="h-step-tag">LEVEL 04</span>
            <span className="h-step-name">WELFARE GAPS</span>
          </div>
          <div className="h-arrow">──▶</div>

          <div className="hierarchy-step hierarchy-step-peak">
            <span className="h-step-tag">LEVEL 05</span>
            <span className="h-step-name">NATIONAL INSIGHTS</span>
          </div>
        </div>

        {/* Capabilities Grid */}
        <div className="capabilities-card-grid">
          {NWIS_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            const isSelected = selectedCap === cap.id;
            return (
              <button
                key={cap.id}
                type="button"
                className={`capability-item-card ${isSelected ? 'active' : ''}`}
                onClick={() => setSelectedCap(cap.id)}
              >
                <div className="cap-card-top">
                  <div className="cap-icon-box">
                    <Icon size={18} />
                  </div>
                  <span className="cap-metric-tag">{cap.metric}</span>
                </div>
                <h3 className="cap-card-title">{cap.title}</h3>
                <p className="cap-card-desc">{cap.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Interactive Capability Showcase: Policy Simulation Terminal */}
        <div className="policy-sim-terminal-card">
          <div className="sim-titlebar">
            <div className="sim-title-left">
              <Sliders size={16} style={{ color: 'var(--brass-gold)' }} />
              <span className="sim-title-text">POLICY LAB</span>
            </div>
            <div className="sim-status-tag">
              <span>SAMPLE DATA</span>
            </div>
          </div>

          <div className="sim-body-grid">
            {/* Control Column */}
            <div className="sim-ctrl-column">
              <div className="sim-ctrl-label-row">
                <span className="ctrl-heading">Income Eligibility Threshold</span>
                <span className="ctrl-value">₹{(incomeCeiling / 100000).toFixed(2)} Lakhs</span>
              </div>
              <p className="ctrl-sub">
                Move the income limit of a ₹6,000 a year scheme to see who gains and what it costs.
              </p>

              <div className="sim-slider-wrap">
                <input
                  type="range"
                  min="100000"
                  max="500000"
                  step="25000"
                  value={incomeCeiling}
                  onChange={(e) => setIncomeCeiling(parseInt(e.target.value, 10))}
                  className="interactive-sim-slider"
                  aria-label="Adjust income eligibility threshold"
                />
                <div className="slider-ticks">
                  <span>₹1.0L</span>
                  <span>₹2.0L (Baseline)</span>
                  <span>₹3.0L</span>
                  <span>₹4.0L</span>
                  <span>₹5.0L</span>
                </div>
              </div>

              <div className="sim-admin-link-row">
                <Link to="/government/login" className="btn-admin-console">
                  <span>Open Government Console</span>
                  <ExternalLink size={14} />
                </Link>
                <span className="admin-console-sub">A demo account is available</span>
              </div>
            </div>

            {/* Impact Metric Cards */}
            <div className="sim-metrics-column">
              <div className="sim-kpi-card">
                <span className="kpi-label">Change in eligible people</span>
                <div className="kpi-val" style={{ color: result.change >= 0 ? 'var(--ledger-green)' : 'var(--seal-vermillion)' }}>
                  {signed(result.changePct, 1)}%
                </div>
                <span className="kpi-sub">Compared with a ₹2 lakh limit</span>
              </div>

              <div className="sim-kpi-card">
                <span className="kpi-label">People gained or lost</span>
                <div className="kpi-val">
                  {signed(result.change)}
                </div>
                <span className="kpi-sub">In one invented district</span>
              </div>

              <div className="sim-kpi-card">
                <span className="kpi-label">Change in yearly cost</span>
                <div className="kpi-val" style={{ color: 'var(--brass-gold)' }}>
                  {signedCrore(result.costChange)}
                </div>
                <span className="kpi-sub">At ₹6,000 a person</span>
              </div>
            </div>
          </div>

          <div className="sim-disclaimer-strip">
            <span>A simple illustration, not a forecast. It uses no citizen records.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
