// KITE-TETHER KARTS — static content: cups, circuits, rivals, kites, spools, items.
export const CUPS = [
  { id: "harbor", name: "Harbor Cup", theme: "sunset", blurb: "Fishing-port straights and low footbridges" },
  { id: "terrace", name: "Terrace Cup", theme: "day", blurb: "Rice-terrace switchbacks above the bay" },
  { id: "volcano", name: "Volcano Coast Cup", theme: "dusk", blurb: "Black-sand bends under ash-warm gusts" },
  { id: "night", name: "Night Kite Cup", theme: "night", blurb: "Lantern gates and moonlit tether lines" },
];

// 16 festival circuits. seed drives a real, different layout per circuit;
// wind = prevailing crosswind strength, bridges = low gates that force a dive.
const C = (name, cup, seed, wind, bridges, laps, corners) =>
  ({ name, cup, seed, wind, bridges, laps, corners });
export const CIRCUITS = [
  C("Salt Pier Sprint", 0, 11, 0.55, 2, 3, ["Gull Post Bend", "Net-Mender Hairpin", "Low Footbridge", "Harbor Mouth"]),
  C("Lantern Quay Loop", 0, 23, 0.65, 3, 3, ["Paper Lantern Row", "Tide Gate", "Ferry Slip Curve", "Quay End"]),
  C("Breakwater Ribbon", 0, 37, 0.8, 2, 3, ["Foam Line", "Beacon Turn", "Spray Bridge", "Breakwater Tip"]),
  C("Fishmarket Dash", 0, 41, 0.5, 4, 3, ["Ice House Corner", "Crate Alley", "Awning Bridge", "Market Bell"]),
  C("Terrace Steps", 1, 53, 0.6, 2, 3, ["First Terrace", "Irrigation Bridge", "Mirror Paddy Bend", "Summit Gate"]),
  C("Bamboo Sluice Run", 1, 67, 0.7, 3, 3, ["Sluice Mouth", "Bamboo Shade", "Waterwheel Bridge", "Lower Paddy"]),
  C("Cloud Farmer Circuit", 1, 71, 0.9, 2, 3, ["Cloud Edge", "Farmer's Elbow", "High Dike", "Rain Ribbon"]),
  C("Green Amphitheatre", 1, 83, 0.55, 3, 3, ["Amphitheatre Rim", "Seedling Straight", "Stone Bridge", "Harvest Bend"]),
  C("Black Sand Hook", 2, 97, 0.85, 2, 3, ["Obsidian Hook", "Steam Vent Bend", "Lava Tube Bridge", "Ashfall Straight"]),
  C("Caldera Rim Road", 2, 103, 1.0, 3, 3, ["Rim Knife-Edge", "Sulfur Drift", "Crater Bridge", "Ember Corner"]),
  C("Pumice Flats GP", 2, 109, 0.75, 2, 3, ["Pumice Flat", "Glass Beach Bend", "Tidepool Bridge", "Vent Field"]),
  C("Ember Coast Classic", 2, 127, 0.95, 4, 3, ["Ember Gate", "Basalt Columns", "Smoke Bridge", "Coast Bell"]),
  C("Moonrise Boardwalk", 3, 131, 0.6, 3, 3, ["Moonrise Pier", "Lantern Bridge", "Silver Tide Bend", "Boardwalk End"]),
  C("Star Chart Circuit", 3, 139, 0.7, 2, 3, ["North Star Bend", "Comet Straight", "Eclipse Bridge", "Milky Way Hairpin"]),
  C("Firefly Estuary", 3, 149, 0.5, 4, 3, ["Firefly Bank", "Mangrove Bridge", "Glowworm Curve", "Estuary Mouth"]),
  C("Midnight Festival Final", 3, 157, 0.9, 3, 3, ["Festival Arch", "Drum Tower Bend", "Grand Lantern Bridge", "Midnight Straight"]),
];

// 12 rival kite-karts. temperament drives kite altitude behaviour, which is
// the telegraph: a rising kite means an overtake is coming on the wind side,
// a diving kite means a bridge is near.
export const RIVALS = [
  { name: "Sinta", kite: "diamond", color: "#ff5470", temperament: "sky-hunter", skill: 0.96 },
  { name: "Bimo", kite: "bird", color: "#ffb340", temperament: "bridge-diver", skill: 0.93 },
  { name: "Rani", kite: "fish", color: "#39c2d7", temperament: "spool-hunter", skill: 0.94 },
  { name: "Damar", kite: "dragon", color: "#7ee081", temperament: "sky-hunter", skill: 0.95 },
  { name: "Laras", kite: "butterfly", color: "#c792ff", temperament: "steady", skill: 0.92 },
  { name: "Eko", kite: "delta", color: "#ffd93d", temperament: "bridge-diver", skill: 0.9 },
  { name: "Maya", kite: "owl", color: "#ff8fab", temperament: "steady", skill: 0.93 },
  { name: "Galih", kite: "shark", color: "#4dabf7", temperament: "sky-hunter", skill: 0.91 },
  { name: "Tari", kite: "phoenix", color: "#ff7b54", temperament: "spool-hunter", skill: 0.94 },
  { name: "Yoga", kite: "turtle", color: "#63e6be", temperament: "steady", skill: 0.89 },
  { name: "Intan", kite: "star", color: "#f783ac", temperament: "bridge-diver", skill: 0.92 },
  { name: "Raka", kite: "comet", color: "#a9e34b", temperament: "sky-hunter", skill: 0.95 },
];

// 8 unlockable kite shapes with real stats (lift = pull per metre,
// stability = less sideways drag, maxTension = snap threshold).
export const KITES = [
  { id: "diamond", name: "Harbor Diamond", lift: 1.0, stability: 1.0, maxTension: 100, unlock: "Start" },
  { id: "bird", name: "Frigate Bird", lift: 1.08, stability: 0.9, maxTension: 95, unlock: "Finish Harbor Cup" },
  { id: "fish", name: "Koi Streamer", lift: 0.95, stability: 1.25, maxTension: 110, unlock: "Win any race" },
  { id: "dragon", name: "Pocket Dragon", lift: 1.18, stability: 0.8, maxTension: 90, unlock: "Finish Terrace Cup" },
  { id: "butterfly", name: "Monsoon Butterfly", lift: 1.02, stability: 1.35, maxTension: 105, unlock: "Gold medal on 4 circuits" },
  { id: "owl", name: "Night Owl", lift: 1.1, stability: 1.1, maxTension: 100, unlock: "Finish Volcano Coast Cup" },
  { id: "phoenix", name: "Ember Phoenix", lift: 1.25, stability: 0.75, maxTension: 85, unlock: "Win Night Kite Cup" },
  { id: "star", name: "Festival Star", lift: 1.15, stability: 1.2, maxTension: 120, unlock: "Gold medal on all 16 circuits" },
];

// 6 spools: line length caps kite altitude, reel speed sets climb/dive rate.
export const SPOOLS = [
  { id: "bamboo", name: "Bamboo Spool", maxAlt: 46, reel: 14, unlock: "Start" },
  { id: "teak", name: "Teak Spool", maxAlt: 50, reel: 16, unlock: "Finish Harbor Cup" },
  { id: "brass", name: "Brass Reel", maxAlt: 54, reel: 18, unlock: "Win any cup" },
  { id: "carbon", name: "Carbon Winch", maxAlt: 58, reel: 21, unlock: "Finish Terrace Cup" },
  { id: "titan", name: "Titanium Winch", maxAlt: 62, reel: 24, unlock: "Finish Volcano Coast Cup" },
  { id: "festival", name: "Grand Festival Winch", maxAlt: 68, reel: 27, unlock: "Win Night Kite Cup" },
];

// Festival pickups, not item boxes.
export const ITEMS = [
  { id: "spool", name: "Spare Spool", icon: "spool", blurb: "+12 m line for 12 s" },
  { id: "tail", name: "Tail Weight", icon: "weight", blurb: "Sideways pull halved for 10 s" },
  { id: "scissors", name: "Wind Scissors", icon: "scissors", blurb: "Cut the tether of the kart ahead" },
  { id: "glue", name: "Paper Glue", icon: "glue", blurb: "Tension repaired to zero" },
];

export const MODES = [
  { id: "cup", name: "Festival Cup", blurb: "4 circuits, points, unlocks" },
  { id: "single", name: "Single Race", blurb: "Any circuit, 8 karts, 3 laps" },
  { id: "trial", name: "Time Trial", blurb: "Race your own ghost kite" },
  { id: "storm", name: "Storm Race", blurb: "Wind flips every lap" },
];

export const BRIDGE_CLEARANCE = 26; // metres: dive below this or snag
export const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
