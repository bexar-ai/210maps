// Lightweight report template metadata (separated from saReportEnrich.js so
// SaLocationBriefing does not eagerly bundle the full report enrichment engine).

export const DEFAULT_REPORT_TEMPLATE = 'overview';

export const REPORT_TEMPLATES = [
  {
    id: 'overview',
    title: 'Executive Overview',
    shortTitle: 'Executive Overview',
    badge: 'EXECUTIVE OVERVIEW',
    description: '3D neighborhood, risk & zoning, civic directory, and ¼-mile activity'
  },
  {
    id: 'real-estate',
    title: 'Real Estate & Development',
    shortTitle: 'Real Estate',
    badge: 'REAL ESTATE & DEVELOPMENT',
    description: 'Parcel value, zoning, flood & clay risk, permits, HUD rents, fiber & TEA schools'
  },
  {
    id: 'land-survey',
    title: 'Land Survey & Environment',
    shortTitle: 'Land Survey',
    badge: 'LAND SURVEY & ENVIRONMENT',
    description: 'Flood/LOMRs, aquifer, SSURGO engineering, geology/karst, wetlands, watersheds & dams'
  },
  {
    id: 'agriculture',
    title: 'Agriculture & Farming',
    shortTitle: 'Agriculture',
    badge: 'AGRICULTURE & FARMING',
    description: 'Prime farmland, soils, aquifer, watersheds, water quality, NRCS dams & imagery'
  },
  {
    id: 'crime-safety',
    title: 'Crime & Public Safety',
    shortTitle: 'Crime & Safety',
    badge: 'CRIME & PUBLIC SAFETY',
    description: '2025 municipal crime rates, 7-day SAPD calls, 30-day BCSO & patrol districts, crashes & fire'
  }
];

export function getReportTemplate(id) {
  return REPORT_TEMPLATES.find(t => t.id === id) || REPORT_TEMPLATES[0];
}
