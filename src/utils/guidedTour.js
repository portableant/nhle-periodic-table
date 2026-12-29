import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

/**
 * Launches the interactive Driver.js guided tour explaining every part of the
 * Periodic Table of Heritage interface. Automatically filters out any step whose
 * target element is hidden on the current viewport.
 */
export function startHeritageTour({ onBeforeStart } = {}) {
  onBeforeStart?.();

  const candidateSteps = [
    {
      popover: {
        title: 'Welcome to the Periodic Table of Heritage',
        description:
          'Explore England’s protected historic sites from Historic England’s National Heritage List (NHLE) arranged like a periodic table—by architectural typology (columns), chronological era (rows), designation tier, and survival rarity.',
        side: 'over',
        align: 'center',
      },
    },
    {
      element: '[data-tour="pack-switcher"]',
      popover: {
        title: 'Themed 100-Site Heritage Packs',
        description:
          'Switch between 6 curated 100-site multi-category packs—including National Atlas, Children’s Favourites, Featured in Books, Film & TV, Holidaymakers’ Travels, Spooky England, and Hidden Gems. All 15 UNESCO World Heritage Jewels stay retained in every pack.',
        side: 'bottom',
        align: 'start',
      },
    },
    {
      element: '[data-tour="live-nhle"]',
      popover: {
        title: 'Live Historic England NHLE Queries',
        description:
          'Query Historic England’s live 400,000+ record ArcGIS database by UK postcode or town radius (2–25 km), browser GPS ("Near Me"), or keyword search. Records returned by a live call glow with an emerald ● LIVE badge and can be isolated with one click.',
        side: 'bottom',
        align: 'end',
      },
    },
    {
      element: '[data-tour="photos-discover"]',
      popover: {
        title: 'Discover & Wikidata Photo Sheen',
        description:
          'Click Discover (or press D) to jump into a surprise heritage landmark. Toggle Photos to glaze every periodic tile with live Wikimedia Commons photography resolved via Wikidata NHLE IDs (P1216).',
        side: 'bottom',
        align: 'end',
      },
    },
    {
      element: '[data-tour="export-menu"]',
      popover: {
        title: 'Poster Export, Local Import & Zoom',
        description:
          'Download your current filtered matrix as a print-ready high-DPI PNG or offline vector SVG poster (complete with embedded Wikimedia card photos and matching typography), drag-and-drop custom JSON/GeoJSON/CSV files, or zoom the table.',
        side: 'bottom',
        align: 'end',
      },
    },
    {
      element: '[data-tour="filter-bar"]',
      popover: {
        title: 'Search, View Modes, Colour Lenses & Trails',
        description:
          'Press / to search instantly (non-matching tiles fade to 15%). Toggle Specimen vs. Family Summary views (V), switch Jewel Typology / Designation / Risk colour modes, filter Heritage at Risk (R), or spotlight thematic Curated Trails and designation codes.',
        side: 'bottom',
        align: 'center',
      },
    },
    {
      element: '[data-tour="group-header-first"]',
      popover: {
        title: 'Typology Columns (Groups I–VIII)',
        description:
          'Each column represents a structural family—from Archaeological Earthworks and Castles to Industrial, Transport, Civic Modernism, and Designed Landscapes. Hover or click a header to highlight its column, or use the eye icon to hide/restore columns.',
        side: 'bottom',
        align: 'start',
      },
    },
    {
      element: '[data-tour="period-label-first"]',
      popover: {
        title: 'Chronological Rows (Periods P1–P8)',
        description:
          'Rows trace 6,000 years from Prehistory (c. 4000 BC) through Roman Britain, Early Medieval, Gothic, Tudor & Stuart, Georgian, Victorian, and Modern & Post-War Britain. Authentic historical gaps remain empty just like the real periodic table.',
        side: 'right',
        align: 'start',
      },
    },
    {
      element: '[data-tour="first-tile"]',
      popover: {
        title: 'Heritage Element Tiles & On-Card ArcGIS Maps',
        description:
          'Each tile shows its atomic order (#01), Survival Rarity Index (R12–R99), bold NHLE designation code (WHS, GI, GII*, SM, RPG, RB, PW), and amber/crimson At Risk corner flags. Click a tile to open its full Wikidata photo & inspector—or hover and click the tiny Map icon to flip the tile itself into a live ArcGIS GeoJSON boundary map!',
        side: 'right',
        align: 'center',
      },
    },
    {
      element: '[data-tour="legend-strip"]',
      popover: {
        title: 'Symbol Key & Keyboard Navigation',
        description:
          'Check NHLE designation meanings anytime here. You can also navigate the entire matrix with Arrow keys, press Enter to inspect, / to search, V to switch views, R for At Risk, D to Discover, and Esc to close.',
        side: 'top',
        align: 'center',
      },
    },
  ];

  // Keep modal intro + only steps whose target element is currently rendered & visible
  const activeSteps = candidateSteps.filter((step) => {
    if (!step.element) return true;
    const el = document.querySelector(step.element);
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });

  const tour = driver({
    showProgress: true,
    animate: true,
    smoothScroll: true,
    allowClose: true,
    stagePadding: 6,
    stageRadius: 12,
    overlayOpacity: 0.56,
    popoverClass: 'heritage-driver-popover',
    nextBtnText: 'Next →',
    prevBtnText: '← Back',
    doneBtnText: 'Explore Table',
    progressText: '{{current}} of {{total}}',
    steps: activeSteps,
  });

  tour.drive();
  return tour;
}
