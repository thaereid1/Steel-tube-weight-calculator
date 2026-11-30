/**
 * UI strings. English only in v1; add `ar` with the same keys later and set dir="rtl".
 * Elements use data-i18n="key" (textContent) or data-i18n-ph="key" (placeholder).
 */
export const STRINGS = {
  en: {
    'app.title': 'Steel Tubes Weight Calculator',
    'app.subtitle': 'CHS · SHS · RHS — EN 10219 / EN 10210',
    'nav.weight': 'Weight',
    'nav.convert': 'Length ⇄ Weight',
    'nav.crane': 'Crane Check',
    'nav.method': 'Method & Sources',

    'f.sectionType': 'Section type',
    'f.process': 'Manufacturing process',
    'f.process.cold': 'Cold-formed (EN 10219)',
    'f.process.hot': 'Hot-finished (EN 10210)',
    'f.D': 'Outside diameter D',
    'f.B': 'Width B',
    'f.H': 'Height H',
    'f.T': 'Wall thickness T',
    'f.length': 'Length per piece',
    'f.qty': 'Quantity (pieces)',
    'f.density': 'Density (kg/m³)',
    'f.dimUnit': 'Dimension unit',
    'f.lenUnit': 'Length unit',
    'f.wUnit': 'Weight unit',

    'r.title': 'Result',
    'r.profile': 'Profile',
    'r.area': 'Cross-section area',
    'r.sharpArea': 'Sharp-corner area (comparison)',
    'r.kgPerM': 'Weight per metre',
    'r.piece': 'Weight per piece',
    'r.total': 'Total weight',
    'r.inertiaX': 'Moment of inertia Ix (axis x–x, parallel to B)',
    'r.inertiaY': 'Moment of inertia Iy (axis y–y, parallel to H)',
    'r.inertiaXShort': 'Moment of inertia Ix (x–x)',
    'r.inertiaYShort': 'Moment of inertia Iy (y–y)',
    'r.inertiaCHS': 'Moment of inertia I (any axis, Ix = Iy)',
    'r.densityUsed': 'Density used',
    'r.disclaimer':
      'Theoretical weight. The calculated weight depends on the corner radius used; actual weight may vary by manufacturer and manufacturing tolerances.',

    'cr.title': 'Corner radius used in calculation',
    'cr.ro': 'Outer corner radius Ro',
    'cr.ri': 'Inner corner radius Ri',
    'cr.lock': 'Keep Ri = Ro − T',
    'cr.reset': 'Reset to default',
    'cr.rule': 'Rule applied',
    'cr.source': 'Source',
    'cr.reliability': 'Reliability',
    'cr.range': 'Permitted Ro range (product tolerance)',
    'cr.weightRange': 'Weight per metre across that Ro range',
    'cr.rel.manufacturer': 'Manufacturer data',
    'cr.rel.standard': 'Standard – calculation value',
    'cr.rel.estimated': 'Estimated',
    'cr.rel.user': 'User-defined',
    'cr.userNote': 'You changed the radius manually. Default would be',

    'cv.mode': 'Conversion',
    'cv.l2w': 'Length → Weight',
    'cv.w2l': 'Weight → Length',
    'cv.totalLength': 'Total length',
    'cv.totalWeight': 'Total weight',
    'cv.pieceLen': 'Piece length (optional, for piece count)',
    'cv.result.weight': 'Weight',
    'cv.result.length': 'Length',
    'cv.result.pieces': 'Full pieces',
    'cv.result.remainder': 'Remainder',

    'crane.warnTitle': 'Indicative check only',
    'crane.warn':
      'This tool does not contain any crane load charts. A result is shown only for a load chart that you enter from the crane manufacturer\'s official document. The official load chart, the crane\'s on-board system and a qualified lifting specialist / approved lift plan always govern.',
    'crane.selectChart': 'Crane load chart',
    'crane.none': '— No load chart entered —',
    'crane.load': 'Load weight',
    'crane.rigging': 'Hook block + rigging weight',
    'crane.radius': 'Working radius (m)',
    'crane.useWeight': 'Use total weight from Weight tab',
    'crane.check': 'Check',
    'crane.result': 'Result',
    'crane.total': 'Total lifted load',
    'crane.capacity': 'Rated capacity (entered chart)',
    'crane.chartRadius': 'Chart radius used (next larger, no interpolation)',
    'crane.util': 'Utilisation',
    'crane.status.not_available': 'RESULT NOT AVAILABLE',
    'crane.status.within': 'Within entered chart capacity',
    'crane.status.caution': 'Within entered chart capacity — CAUTION (≥ 90 %)',
    'crane.status.overload': 'OVERLOAD – DO NOT LIFT',
    'crane.naAdvice': 'Refer to the original manufacturer load chart and a qualified lifting specialist.',
    'crane.na.noChart': 'No verified load chart has been entered for a crane model.',
    'crane.na.invalidChart': 'The selected load chart is incomplete or invalid.',
    'crane.na.noLoad': 'Enter the load weight.',
    'crane.na.badRigging': 'Rigging weight is invalid.',
    'crane.na.noRadius': 'Enter the working radius.',
    'crane.na.belowChart': 'Working radius is smaller than the first radius in the chart.',
    'crane.na.beyondChart': 'Working radius is beyond the last radius in the chart — lifting not covered by the chart.',

    'crane.lib': 'Load chart library (stored in this browser only)',
    'crane.add': 'Add load chart',
    'crane.manufacturer': 'Manufacturer',
    'crane.model': 'Model',
    'crane.configuration': 'Configuration (boom length, counterweight, outriggers…)',
    'crane.source': 'Source document reference (title, revision, page/table)',
    'crane.rows': 'Chart rows: radius (m), capacity (t) — one pair per line',
    'crane.confirm':
      'I confirm these values are copied exactly from the manufacturer\'s official load chart for this configuration.',
    'crane.save': 'Save chart',
    'crane.cancel': 'Cancel',
    'crane.delete': 'Delete',
    'crane.export': 'Export JSON',
    'crane.import': 'Import JSON',
    'crane.empty': 'No load charts stored.',
    'crane.err.chart': 'Chart is not valid.',
    'crane.err.manufacturer': 'Manufacturer is required.',
    'crane.err.model': 'Model is required.',
    'crane.err.configuration': 'Configuration is required.',
    'crane.err.source': 'Source document reference is required.',
    'crane.err.confirmed': 'You must confirm the data comes from the official load chart.',
    'crane.err.rowsCount': 'At least two chart rows are required.',
    'crane.err.rowValue': 'All radius and capacity values must be positive numbers.',
    'crane.err.rowsOrder': 'Radii must be strictly increasing.',
    'crane.err.capacityIncreasing': 'Capacity must not increase with radius — check the data.',

    'err.type': 'Select a section type.',
    'err.thickness': 'Enter a positive wall thickness.',
    'err.diameter': 'Enter a positive outside diameter.',
    'err.width': 'Enter a positive width.',
    'err.height': 'Enter a positive height.',
    'err.thicknessTooLargeCHS': 'Wall thickness is too large for this diameter (2T must be less than D).',
    'err.thicknessTooLargeRect': 'Wall thickness is too large for these dimensions (2T must be less than the smaller side).',
    'err.ro': 'Outer radius must be zero or positive.',
    'err.ri': 'Inner radius must be zero or positive.',
    'err.roTooLarge': 'Outer radius cannot exceed half the smaller side.',
    'err.riGreaterThanRo': 'Inner radius cannot exceed the outer radius.',
    'err.riTooLarge': 'Inner radius is too large for the inner opening.',
    'err.density': 'Enter a positive density.',
    'err.length': 'Enter a positive length.',
    'err.qty': 'Enter a positive quantity.',
    'err.weight': 'Enter a positive weight.',
  },
};

let lang = 'en';

export function t(key) {
  return (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.en[key] ?? key;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
