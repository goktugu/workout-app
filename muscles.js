// Minimalist dual-view (Ön & Arka) anatomical SVG muscle map for OLED UI

export const MUSCLE_TR = {
  chest: 'Göğüs',
  front_delts: 'Ön Omuz',
  side_delts: 'Yan Omuz',
  rear_delts: 'Arka Omuz',
  traps: 'Trapez',
  lats: 'Kanat (Lat)',
  mid_back: 'Orta Sırt',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Ön Kol',
  abs: 'Karın',
  quads: 'Ön Bacak',
  hamstrings: 'Arka Bacak',
  glutes: 'Kalça',
  adductors: 'İç Bacak',
  calves: 'Kalf',
};

const BASE_FILL = '#272730';
const BODY_SILHOUETTE = '#191920';
const STROKE = '#363642';

function getZoneColor(zone, mode, data) {
  if (mode === 'anatomy') {
    if (data.primary?.includes(zone)) return '#0a84ff';
    if (data.secondary?.includes(zone)) return 'rgba(10, 132, 255, 0.36)';
    return BASE_FILL;
  }
  // Heatmap mode: data is { counts: Record<zone, number>, max: number }
  const val = data.counts?.[zone] || 0;
  if (val <= 0) return BASE_FILL;
  const ratio = Math.min(1, val / Math.max(1, data.max || 6));
  if (ratio >= 0.72) return '#30d158';
  if (ratio >= 0.38) return '#0a84ff';
  return 'rgba(10, 132, 255, 0.42)';
}

function renderDualSVG(mode, data) {
  const c = (z) => getZoneColor(z, mode, data);

  return `
    <div class="muscle-map-wrap">
      <div class="muscle-view">
        <svg viewBox="0 0 140 280" class="muscle-svg" aria-label="Ön kas haritası">
          <!-- Head & Neck -->
          <circle cx="70" cy="24" r="14" fill="${BODY_SILHOUETTE}" stroke="${STROKE}" stroke-width="1"/>
          <rect x="63" y="38" width="14" height="11" rx="4" fill="${BODY_SILHOUETTE}"/>
          <!-- Torso Base -->
          <path d="M44 52 C52 47, 88 47, 96 52 L92 128 C82 135, 58 135, 48 128 Z" fill="${BODY_SILHOUETTE}" stroke="${STROKE}" stroke-width="0.8"/>

          <!-- Traps (front upper neck) -->
          <path d="M55 48 L63 42 L63 51 L48 53 Z" fill="${c('traps')}"/>
          <path d="M85 48 L77 42 L77 51 L92 53 Z" fill="${c('traps')}"/>

          <!-- Chest (Pectorals) -->
          <path d="M47 57 C52 54, 65 55, 69 59 L69 78 C62 80, 51 77, 46 70 Z" fill="${c('chest')}"/>
          <path d="M93 57 C88 54, 75 55, 71 59 L71 78 C78 80, 89 77, 94 70 Z" fill="${c('chest')}"/>

          <!-- Front & Side Delts -->
          <path d="M37 56 C41 51, 47 52, 48 58 L46 72 C41 72, 37 67, 37 56 Z" fill="${c('front_delts')}"/>
          <path d="M103 56 C99 51, 93 52, 92 58 L94 72 C99 72, 103 67, 103 56 Z" fill="${c('front_delts')}"/>
          <path d="M33 61 C35 55, 39 54, 41 59 L39 74 C35 74, 32 69, 33 61 Z" fill="${c('side_delts')}"/>
          <path d="M107 61 C105 55, 101 54, 99 59 L101 74 C105 74, 108 69, 107 61 Z" fill="${c('side_delts')}"/>

          <!-- Biceps -->
          <path d="M33 76 L43 75 L41 104 L31 103 Z" rx="5" fill="${c('biceps')}"/>
          <path d="M107 76 L97 75 L99 104 L109 103 Z" rx="5" fill="${c('biceps')}"/>

          <!-- Forearms -->
          <path d="M30 107 L40 108 L35 140 L26 138 Z" fill="${c('forearms')}"/>
          <path d="M110 107 L100 108 L105 140 L114 138 Z" fill="${c('forearms')}"/>
          <ellipse cx="29" cy="147" rx="5" ry="7" fill="${BODY_SILHOUETTE}"/>
          <ellipse cx="111" cy="147" rx="5" ry="7" fill="${BODY_SILHOUETTE}"/>

          <!-- Abs -->
          <rect x="59" y="82" width="10" height="11" rx="3" fill="${c('abs')}"/>
          <rect x="71" y="82" width="10" height="11" rx="3" fill="${c('abs')}"/>
          <rect x="59" y="95" width="10" height="11" rx="3" fill="${c('abs')}"/>
          <rect x="71" y="95" width="10" height="11" rx="3" fill="${c('abs')}"/>
          <rect x="60" y="108" width="9" height="13" rx="3" fill="${c('abs')}"/>
          <rect x="71" y="108" width="9" height="13" rx="3" fill="${c('abs')}"/>

          <!-- Quads -->
          <path d="M47 136 L65 139 L63 196 L48 194 Z" fill="${c('quads')}"/>
          <path d="M93 136 L75 139 L77 196 L92 194 Z" fill="${c('quads')}"/>

          <!-- Adductors (Inner Thigh) -->
          <path d="M66 139 L70 144 L67 182 L64 182 Z" fill="${c('adductors')}"/>
          <path d="M74 139 L70 144 L73 182 L76 182 Z" fill="${c('adductors')}"/>

          <!-- Knees & Calves -->
          <ellipse cx="56" cy="202" rx="7" ry="6" fill="${BODY_SILHOUETTE}"/>
          <ellipse cx="84" cy="202" rx="7" ry="6" fill="${BODY_SILHOUETTE}"/>
          <path d="M49 211 L63 211 L60 256 L51 256 Z" fill="${c('calves')}"/>
          <path d="M91 211 L77 211 L80 256 L89 256 Z" fill="${c('calves')}"/>
          <ellipse cx="55" cy="264" rx="7" ry="4" fill="${BODY_SILHOUETTE}"/>
          <ellipse cx="85" cy="264" rx="7" ry="4" fill="${BODY_SILHOUETTE}"/>
        </svg>
        <div class="muscle-view-lbl">Ön</div>
      </div>

      <div class="muscle-view">
        <svg viewBox="0 0 140 280" class="muscle-svg" aria-label="Arka kas haritası">
          <!-- Head & Neck -->
          <circle cx="70" cy="24" r="14" fill="${BODY_SILHOUETTE}" stroke="${STROKE}" stroke-width="1"/>
          <rect x="63" y="38" width="14" height="11" rx="4" fill="${BODY_SILHOUETTE}"/>
          <!-- Torso Base -->
          <path d="M44 52 C52 47, 88 47, 96 52 L92 128 C82 135, 58 135, 48 128 Z" fill="${BODY_SILHOUETTE}" stroke="${STROKE}" stroke-width="0.8"/>

          <!-- Traps -->
          <path d="M62 43 L78 43 L87 56 L70 72 L53 56 Z" fill="${c('traps')}"/>

          <!-- Rear Delts -->
          <path d="M34 59 C38 52, 46 52, 49 58 L46 72 C39 73, 34 68, 34 59 Z" fill="${c('rear_delts')}"/>
          <path d="M106 59 C102 52, 94 52, 91 58 L94 72 C101 73, 106 68, 106 59 Z" fill="${c('rear_delts')}"/>

          <!-- Mid Back (Rhomboids / Erectors) -->
          <path d="M55 62 L69 74 L69 108 L58 102 Z" fill="${c('mid_back')}"/>
          <path d="M85 62 L71 74 L71 108 L82 102 Z" fill="${c('mid_back')}"/>

          <!-- Lats -->
          <path d="M47 73 L56 76 L58 112 L49 104 Z" fill="${c('lats')}"/>
          <path d="M93 73 L84 76 L82 112 L91 104 Z" fill="${c('lats')}"/>

          <!-- Triceps -->
          <path d="M33 76 L43 75 L41 104 L31 103 Z" fill="${c('triceps')}"/>
          <path d="M107 76 L97 75 L99 104 L109 103 Z" fill="${c('triceps')}"/>

          <!-- Forearms -->
          <path d="M30 107 L40 108 L35 140 L26 138 Z" fill="${c('forearms')}"/>
          <path d="M110 107 L100 108 L105 140 L114 138 Z" fill="${c('forearms')}"/>
          <ellipse cx="29" cy="147" rx="5" ry="7" fill="${BODY_SILHOUETTE}"/>
          <ellipse cx="111" cy="147" rx="5" ry="7" fill="${BODY_SILHOUETTE}"/>

          <!-- Glutes -->
          <path d="M47 126 C55 123, 66 124, 69 130 L68 152 C58 155, 48 150, 46 140 Z" fill="${c('glutes')}"/>
          <path d="M93 126 C85 123, 74 124, 71 130 L72 152 C82 155, 92 150, 94 140 Z" fill="${c('glutes')}"/>

          <!-- Hamstrings -->
          <path d="M48 155 L66 156 L64 198 L49 197 Z" fill="${c('hamstrings')}"/>
          <path d="M92 155 L74 156 L76 198 L91 197 Z" fill="${c('hamstrings')}"/>

          <!-- Calves (Back) -->
          <path d="M48 206 C53 203, 60 203, 64 206 L61 256 L51 256 Z" fill="${c('calves')}"/>
          <path d="M92 206 C87 203, 80 203, 76 206 L79 256 L89 256 Z" fill="${c('calves')}"/>
          <ellipse cx="55" cy="264" rx="7" ry="4" fill="${BODY_SILHOUETTE}"/>
          <ellipse cx="85" cy="264" rx="7" ry="4" fill="${BODY_SILHOUETTE}"/>
        </svg>
        <div class="muscle-view-lbl">Arka</div>
      </div>
    </div>
  `;
}

export function renderMuscleMapSVG(primary = [], secondary = []) {
  const pLabels = primary.map((k) => MUSCLE_TR[k] || k).join(', ');
  const sLabels = secondary.map((k) => MUSCLE_TR[k] || k).join(', ');
  return `
    ${renderDualSVG('anatomy', { primary, secondary })}
    <div class="muscle-legend">
      ${pLabels ? `<span class="legend-item"><span class="legend-dot primary"></span>${pLabels}</span>` : ''}
      ${sLabels ? `<span class="legend-item"><span class="legend-dot secondary"></span>${sLabels}</span>` : ''}
    </div>
  `;
}

export function renderMuscleHeatmapSVG(counts = {}) {
  const vals = Object.values(counts).filter((v) => v > 0);
  const max = Math.max(1, ...vals);
  const topZones = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return `
    ${renderDualSVG('heatmap', { counts, max })}
    ${topZones.length ? `
      <div class="muscle-legend" style="margin-top:10px;">
        ${topZones.map(([k, v]) => `
          <span class="legend-item mono"><span class="legend-dot" style="background:${getZoneColor(k, 'heatmap', { counts, max })};"></span>${MUSCLE_TR[k] || k} ${Math.round(v)}</span>
        `).join('')}
      </div>
    ` : '<div class="caption" style="text-align:center; margin-top:8px;">Son 7 günde kayıtlı set yok.</div>'}
  `;
}
