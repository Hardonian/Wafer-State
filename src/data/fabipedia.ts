export type FabipediaTab = 'buildings' | 'tech' | 'regions' | 'events';

export interface FabipediaEntry {
  id: string;
  tab: FabipediaTab;
  title: string;
  nickname: string;
  analogy: string;
  howItWorks: string;
  gameRule: string;
  didYouKnow: string;
}

export const FABIPEDIA_TABS: { id: FabipediaTab; label: string }[] = [
  { id: 'buildings', label: 'Buildings' },
  { id: 'tech', label: 'Tech & Physics' },
  { id: 'regions', label: 'Regions & Trade' },
  { id: 'events', label: 'Events & History' },
];

export const FABIPEDIA_ENTRIES: FabipediaEntry[] = [
  // ==================== BUILDINGS (10) ====================
  {
    id: 'bldg_litho_bay',
    tab: 'buildings',
    title: 'Lithography Bay',
    nickname: 'Laser Printer',
    analogy:
      'Think of a slide projector shrunk down a million times, stenciling billions of microscopic light switches onto a mirror-flat silicon pizza.',
    howItWorks:
      'A photolithography scanner beams ultraviolet light through a patterned quartz mask (reticle) onto a silicon wafer coated in light-sensitive photoresist. Chemical baths then etch the exposed pattern layer by layer—up to 100+ layers per chip.',
    gameRule:
      'Produces wafer starts and revenue scaled by your active node tier (28nm down to 1.4nm). Draws heavy power, Ultra-Pure Water, and generates heat. Gains adjacency synergy next to Dust Zappers, Microscope Clinics, Mega Fans, and Chip Spas.',
    didYouKnow:
      'Modern extreme-ultraviolet (EUV) scanners vaporize 50,000 microscopic droplets of molten tin per second with a high-power laser just to generate 13.5-nanometer light.',
  },
  {
    id: 'bldg_packaging_fab',
    tab: 'buildings',
    title: '3D Packaging Line',
    nickname: 'Lego Stacker',
    analogy:
      'Once tiny processor tiles are baked and cut apart, this precision assembly studio snaps them together like microscopic high-speed Lego bricks on a silicon bridge.',
    howItWorks:
      'Advanced 2.5D and 3D packaging places multiple smaller "chiplets" and high-bandwidth memory stacks side-by-side or vertically on a fine-pitch silicon interposer, using copper micro-bumps or direct copper-to-copper hybrid bonding.',
    gameRule:
      'Converts good silicon dies into shippable units. If packaging capacity falls below packaging demand, finished dies sit unsold at the dock—limiting both revenue and market share.',
    didYouKnow:
      'Because smaller chiplets experience fewer random defects per die than one giant monolithic chip, advanced packaging can dramatically boost effective manufacturing yield.',
  },
  {
    id: 'bldg_upw_plant',
    tab: 'buildings',
    title: 'UPW Purification Plant',
    nickname: 'Chip Spa',
    analogy:
      'If tap water is like muddy rainwater compared to a fab’s needs, Ultra-Pure Water is water so aggressively purified it behaves like an atomic-level lint roller.',
    howItWorks:
      'Multi-stage reverse osmosis, ultraviolet sterilization, and ion-exchange resin beds strip away virtually every mineral, dissolved gas, and organic molecule until electrical resistivity reaches 18.2 megaohm-centimeters.',
    gameRule:
      'Supplies Ultra-Pure Water (ML/day) required for wafer rinsing and chemical polishing. Running short causes rinse contamination that rapidly increases defect density.',
    didYouKnow:
      'A single large semiconductor megafab can consume over 10 million liters of water per day—roughly the usage of a town of 30,000 people—though leading fabs recycle 80–90% in closed loops.',
  },
  {
    id: 'bldg_cooling_tower',
    tab: 'buildings',
    title: 'Cryo-Thermal Chiller',
    nickname: 'Mega Fan',
    analogy:
      'Like an Olympic ice bath for multi-million-dollar lasers—keeping metal lenses from expanding even a fraction of a hair’s width.',
    howItWorks:
      'Closed-loop chilled water plants and precision thermal exchangers remove megawatts of waste heat from lithography lasers, vacuum pumps, and plasma etchers while holding fab ambient temperature within ±0.1 °C.',
    gameRule:
      'Supplies campus cooling capacity and gives extra local heat relief to adjacent Lithography Bays. If thermal load exceeds cooling capacity, thermal drift blurs circuits and slashes yield.',
    didYouKnow:
      'A temperature shift of just 0.5 °C can expand a 300mm silicon wafer by over 350 nanometers—nearly 200 times wider than a 2nm transistor feature!',
  },
  {
    id: 'bldg_power_substation',
    tab: 'buildings',
    title: 'Grid Substation & BESS',
    nickname: 'Power Heart',
    analogy:
      'A giant hospital-grade surge protector and battery bank that keeps the fab’s heartbeat steady even if lightning strikes the city grid.',
    howItWorks:
      'Dedicated high-voltage substations paired with flywheel or lithium battery energy storage systems (BESS) condition incoming power, ironing out millisecond voltage sags that would otherwise abort live wafer exposures.',
    gameRule:
      'Provides clean megawatts (MW) for every building on campus. Any power deficit triggers voltage sags across production bays, sharply hurting yield.',
    didYouKnow:
      'A single cutting-edge EUV lithography machine draws over 1 megawatt of electricity on its own—about the same power draw as 800 average homes.',
  },
  {
    id: 'bldg_cleanroom_hepa',
    tab: 'buildings',
    title: 'ISO-1 Cleanroom Core',
    nickname: 'Dust Zapper',
    analogy:
      'Imagine an indoor waterfall of ultra-filtered air pushing every invisible speck of dust straight down through grates in the floor before it can touch a chip.',
    howItWorks:
      'Ceiling-wide ULPA (Ultra-Low Particulate Air) filter banks drive continuous laminar vertical airflow, replacing all air in the room hundreds of times per hour under positive pressure.',
    gameRule:
      'Raises your campus Cleanroom Score. Smaller nodes demand cleaner air (up to 94+ for 1.4nm); exceeding the target trims defect density further.',
    didYouKnow:
      'An ISO Class 1 cleanroom allows no more than 10 particles of 0.1-micron size per cubic meter—over a million times cleaner than a typical hospital operating room.',
  },
  {
    id: 'bldg_metrology_lab',
    tab: 'buildings',
    title: 'E-Beam Metrology Lab',
    nickname: 'Microscope Clinic',
    analogy:
      'A super-powered quality-control doctor who X-rays wafers halfway through baking so mistakes get fixed before ruining the whole batch.',
    howItWorks:
      'Scanning electron microscopes (SEM) and optical scatterometers measure feature widths, layer alignment (overlay), and microscopic killer particles between process steps in real time.',
    gameRule:
      'Increases Defect Inspection coverage, cutting effective defect density via Murphy–Poisson physics, and adds steady R&D points each quarter.',
    didYouKnow:
      'Modern wafers undergo hundreds of metrology checkpoints during their 2-to-3-month journey through a fab, generating terabytes of inspection imagery every single day.',
  },
  {
    id: 'bldg_rd_lab',
    tab: 'buildings',
    title: 'Process R&D Center',
    nickname: 'Brain Lab',
    analogy:
      'The culinary test kitchen where physicists invent new transistor recipes years before they hit the main factory floor.',
    howItWorks:
      'Process integration engineers simulate new gate materials, test experimental photoresists, and run pilot wafers to shrink transistors while keeping electrical leakage in check.',
    gameRule:
      'Generates R&D points each quarter to unlock smaller nodes (14nm -> 1.4nm), yield physics breakthroughs, and geopolitical supply techs. Gets synergy beside Engineer Villages and Microscope Clinics.',
    didYouKnow:
      'Developing a single new leading-edge process node from early physics to mass production routinely takes 4 to 6 years and billions of dollars in R&D.',
  },
  {
    id: 'bldg_talent_campus',
    tab: 'buildings',
    title: 'Engineer Academy',
    nickname: 'Engineer Village',
    analogy:
      'A lively university-style neighborhood with labs, espresso bars, and fellowships that turns curious graduates into world-class chip whisperers.',
    howItWorks:
      'Co-located training fabs, university partnerships, and livable engineer housing build deep institutional tacit knowledge—the subtle craft of tuning hundreds of finicky tools in harmony.',
    gameRule:
      'Raises campus Talent Skill (0–100), which directly reduces defect rates across all nodes and amplifies R&D output.',
    didYouKnow:
      'Even with identical machines installed in two different factories, a seasoned team of yield engineers can often ramp a new process node 20–30% faster than a newly assembled crew.',
  },
  {
    id: 'bldg_trade_embassy',
    tab: 'buildings',
    title: 'Supply & Treaty Hub',
    nickname: 'Trade Bridge',
    analogy:
      'A friendly international airport lounge for chip diplomats, customs auditors, and specialty-gas suppliers keeping trade lanes open.',
    howItWorks:
      'Multi-nation compliance teams, dual-source procurement offices, and trade delegations negotiate export assurances, qualify backup material vendors, and coordinate global customer allocations.',
    gameRule:
      'Actively lowers Geopolitical Tension every quarter—vital for preventing tariffs above 45 tension and avoiding a game-ending Embargo at 100.',
    didYouKnow:
      'A single smartphone processor typically crosses international borders over 70 times during design, wafer fabrication, chemical sourcing, assembly, and final device testing.',
  },

  // ==================== TECH & PHYSICS (8) ====================
  {
    id: 'tech_murphy_yield',
    tab: 'tech',
    title: 'Murphy–Poisson Yield Physics',
    nickname: 'The Speck-of-Dust Math',
    analogy:
      'Imagine throwing sprinkles randomly onto a tray of brownies. Bigger brownies—or more sprinkles—mean fewer completely sprinkle-free brownies survive.',
    howItWorks:
      'Real semiconductor yield follows the Murphy integral model: Y = ((1 - e^(-D*A)) / (D*A))^2, where D is defect density (defects/cm²) and A is die area. It captures the real-world fact that defects cluster unevenly across wafers.',
    gameRule:
      'Your Yield % updates live from node difficulty, Cleanroom Score, Thermal Margin, UPW Water, Power Stability, Metrology, Talent, and Process Maturity. Hit >=75% yield on 2nm/1.4nm to qualify for victory.',
    didYouKnow:
      'Proposed by Bernard Murphy in 1964, the Murphy yield model remains one of the most widely taught equations in semiconductor engineering over 60 years later.',
  },
  {
    id: 'tech_euv_litho',
    tab: 'tech',
    title: 'EUV & High-NA Lithography',
    nickname: 'Painting With X-Ray-Like Light',
    analogy:
      'Trying to paint a tiny portrait with a house-painting roller is impossible—you need an unimaginably fine brush. EUV light is that ultra-fine brush.',
    howItWorks:
      'Extreme Ultraviolet light has a wavelength of just 13.5 nanometers (14× shorter than older deep-UV lasers). Because glass absorbs EUV light, the entire machine operates in a vacuum using atomically smooth Bragg mirrors. High-NA EUV widens the optical aperture from 0.33 to 0.55 for even sharper features.',
    gameRule:
      'Unlocking 5nm EUV, 2nm, and 1.4nm High-NA multiplies revenue per wafer and market appeal, while sharply increasing power, water, cooling, and cleanroom requirements.',
    didYouKnow:
      'The mirrors inside a High-NA EUV scanner are so flat that if one were scaled up to the size of an entire continent, its tallest bump would be less than a millimeter high.',
  },
  {
    id: 'tech_cleanroom_iso',
    tab: 'tech',
    title: 'Cleanroom ISO Classes',
    nickname: 'Invisible-Dust Gymnastics',
    analogy:
      'To a 2-nanometer wire, a single flake of human skin or pollen grain is like a multi-story skyscraper crashing onto a highway.',
    howItWorks:
      'ISO cleanroom ratings count maximum airborne particles per cubic meter. Modern fabs isolate wafers inside sealed nitrogen-purged FOUP pods moved by ceiling robots so human operators never breathe near bare silicon.',
    gameRule:
      'Each process node sets a target Cleanroom Score (from 32 at 28nm up to 94 at 1.4nm). Falling short inflates defect density; exceeding it earns a clean-air bonus.',
    didYouKnow:
      'Cleanroom "bunny suits" are not worn to protect engineers from the wafers—they are worn to protect the wafers from the millions of microscopic particles humans shed every minute.',
  },
  {
    id: 'tech_upw_water',
    tab: 'tech',
    title: 'Ultra-Pure Water (UPW) & Reclaim',
    nickname: 'Hungry Water',
    analogy:
      'Normal bottled water contains tasty minerals—which would leave deadly crusty spots on a microchip. UPW is stripped so bare that it eagerly dissolves anything left behind.',
    howItWorks:
      'Between etching and polishing steps, wafers are rinsed in heated and ambient UPW. Closed-loop reclaim plants segregate lightly used rinse water, re-polish it through membrane bioreactors and reverse osmosis, and return it to the fab.',
    gameRule:
      'Every Litho Bay consumes more UPW as you shrink nodes. Closed-Loop UPW Reclaim boosts total campus UPW supply efficiency by +35%.',
    didYouKnow:
      'Ultra-Pure Water is so stripped of dissolved ions that it will slowly corrode ordinary steel pipes—fabs have to pump it through ultra-smooth specialty fluoropolymer tubing.',
  },
  {
    id: 'tech_3d_packaging',
    tab: 'tech',
    title: '3D Chiplet Packaging',
    nickname: 'Vertical Silicon Skyscrapers',
    analogy:
      'When a city runs out of flat land, architects build skyscrapers connected by express elevators instead of stretching highways forever.',
    howItWorks:
      'Through-Silicon Vias (TSVs) and hybrid copper bonding connect vertically stacked compute dies and memory cubes with micrometer-short links, slashing data-movement energy and boosting bandwidth.',
    gameRule:
      'Hybrid-Bond 3D Chiplets expands Packaging Line capacity by +45%, reduces effective defect loss by 12%, and serves as a prerequisite for 1.4nm High-NA EUV.',
    didYouKnow:
      'In modern hybrid bonding, two polished silicon wafers are pressed together at room temperature so their copper pads fuse atom-to-atom without any solder balls at all.',
  },
  {
    id: 'tech_thermal_drift',
    tab: 'tech',
    title: 'Thermal Drift & Liquid Cooling',
    nickname: 'Stopping Heat Wobble',
    analogy:
      'Just like a metal bridge expands on a scorching July afternoon, hot lithography lenses shift by nanometers and knock stacked chip layers out of alignment.',
    howItWorks:
      'Precision chilled-water manifolds and direct-to-die liquid loops absorb high heat fluxes from optical chambers, wafer chucks, and power electronics, preventing overlay misalignment.',
    gameRule:
      'Keep Cooling Capacity >= Thermal Load at all times. Direct-to-Die Liquid Cooling boosts chiller efficiency by +42%.',
    didYouKnow:
      'Overlay accuracy between two consecutive lithography layers at 2nm must stay tighter than ~1.5 nanometers—roughly the width of 7 silicon atoms side by side.',
  },
  {
    id: 'tech_finfet_gaa',
    tab: 'tech',
    title: 'Planar → FinFET → GAA Nanosheets',
    nickname: 'How Transistors Grew 3D',
    analogy:
      'Turning off a garden hose with one foot (Planar) leaks at high pressure; squeezing it on three sides (FinFET) works better; wrapping your whole fist around it (Gate-All-Around) stops every drop.',
    howItWorks:
      'As transistors shrank below 22nm, flat gates could no longer stop electrons leaking. FinFET stood the channel up like a shark fin, and Gate-All-Around (GAA) stacks horizontal silicon nanosheets completely wrapped by gate metal.',
    gameRule:
      'Advancing through 14nm FinFET and 3nm GAA boosts revenue per wafer and market demand while tightening process control tolerances.',
    didYouKnow:
      'A single modern AI processor packs over 100 billion tiny Gate-All-Around or FinFET switches onto an area smaller than a business card.',
  },
  {
    id: 'tech_backside_power',
    tab: 'tech',
    title: 'Backside Power Delivery (BSPDN)',
    nickname: 'Moving Power Cables to the Basement',
    analogy:
      'Instead of tangling power lines and high-speed fiber-optic data cables in the same crowded hallway, engineers route all power through the basement floor.',
    howItWorks:
      'By thinning the silicon wafer from behind and etching nano-TSVs to deliver voltage directly from the backside, engineers free up the top metal layers exclusively for clean, high-speed signal routing.',
    gameRule:
      'Unlocking 2nm Backside Power makes your foundry eligible for Campaign Victory (>=75% yield & >=35% market share) and expands your market share ceiling.',
    didYouKnow:
      'To build backside power networks, fabs bond the wafer upside-down to a carrier wafer and grind the original silicon down until it is thinner than a human hair.',
  },

  // ==================== REGIONS & TRADE (5) ====================
  {
    id: 'region_pacific_island',
    tab: 'regions',
    title: 'Pacific Island Hub',
    nickname: 'The Silicon Cluster',
    analogy:
      'Like a bustling culinary district where spice merchants, knife-makers, and master chefs all live two blocks apart—making innovation lightning fast.',
    howItWorks:
      'Dense geographic clustering means equipment service engineers, specialty gas suppliers, and packaging houses sit minutes from the cleanroom, slashing downtime and accelerating yield ramps.',
    gameRule:
      'Starts with high talent (64), +18% R&D speed, and -10% defect rate, balanced by higher seismic/typhoon risk and faster geopolitical tension drift.',
    didYouKnow:
      'In densely clustered semiconductor corridors, engineers can often source a replacement custom valve or optical sensor in under two hours—whereas remote fabs may wait days by air freight.',
  },
  {
    id: 'region_desert_subsidy',
    tab: 'regions',
    title: 'Desert Subsidy Belt',
    nickname: 'Sun & Capex Oasis',
    analogy:
      'Huge open construction pads, generous public grants, and endless sunshine—just remember to bring plenty of recycled water and industrial air conditioning.',
    howItWorks:
      'Arid industrial zones offer low seismic risk, expansive land for megafab shells, and massive solar power capacity, requiring closed-loop water recycling and high-capacity chiller plants to thrive.',
    gameRule:
      'Starts with $265M cash, -12% build costs, and +25% power output, offset by -22% UPW water yield, -20% cooling efficiency, and frequent drought events.',
    didYouKnow:
      'Modern desert fabs pioneer "near-zero liquid discharge" water plants that purify and reuse the same water droplet multiple times before recovering solid mineral salts.',
  },
  {
    id: 'region_northern_hydro',
    tab: 'regions',
    title: 'Northern Hydro Grid',
    nickname: 'The Glacial Megafab',
    analogy:
      'Mother Nature provides free ice-cold air, pristine mountain water, and clean dam electricity—giving your physics team a huge head start.',
    howItWorks:
      'Cold climates enable "free cooling" heat exchangers for much of the year, while hydroelectric grids supply low-carbon, rock-steady baseload megawatts and soft, low-mineral water.',
    gameRule:
      'Enjoys +30% cooling, +28% UPW output, and +22% power capacity with low upkeep, but starts with smaller talent (44) and lower initial market share (6%).',
    didYouKnow:
      'Cooling and air handling can consume 30–40% of a semiconductor plant’s total electricity, making cool-climate hydro corridors prized for sustainable chipmaking.',
  },
  {
    id: 'region_atlantic_corridor',
    tab: 'regions',
    title: 'Atlantic Treaty Corridor',
    nickname: 'The Diplomatic Safe Harbor',
    analogy:
      'A high-trust trade alliance backed by research universities and treaty guarantees—costlier to operate, yet calm even in geopolitical storms.',
    howItWorks:
      'Deep multilateral trade agreements, top optics and materials universities, and predictable export frameworks insulate foundries from sudden tariff spikes and diplomatic embargoes.',
    gameRule:
      'Lowest tension drift (+0.45/qtr), starting tension 8, +15% market access, and +8% R&D speed, balanced by +12% upkeep and +8% construction costs.',
    didYouKnow:
      'Global semiconductor manufacturing relies on a truly international web: precision optics from Europe, specialty resists and wafers from East Asia, and electronic design software from North America.',
  },
  {
    id: 'region_foundry_econ',
    tab: 'regions',
    title: 'Foundry Economics & Market Share',
    nickname: 'Why Yield Is King',
    analogy:
      'Running a megafab costs almost the same whether 40% or 90% of chips work—so every extra percent of yield goes straight to profit and customer trust.',
    howItWorks:
      'Semiconductor fabrication has immense fixed capital costs and steep learning curves. Customers commit flagship chip orders to foundries that prove both cutting-edge transistor density and dependable high yield.',
    gameRule:
      'Market Share moves smoothly toward your equilibrium share based on shipped volume, node prestige, yield (>=65% threshold), and low tension (above 45 tension, tariff drag slows growth).',
    didYouKnow:
      'Because a single leading-edge fab can cost $15–20 billion to build and equip, factories run 24 hours a day, 365 days a year—halting production even for a day costs millions.',
  },

  // ==================== EVENTS & HISTORY (5) ====================
  {
    id: 'event_seismic_fabs',
    tab: 'events',
    title: 'Seismic Dampening in Fabs',
    nickname: 'Shock Absorbers for Lasers',
    analogy:
      'Putting a skyscraper-sized factory on giant rubber-and-steel shock absorbers so an earthquake feels like a gentle sway to delicate mirrors.',
    howItWorks:
      'Quake-zone fabs sit on deep bedrock pilings, base-isolation bearings, and active hydraulic dampers. Automated accelerometers trigger instant "scram" pauses before primary shockwaves arrive.',
    gameRule:
      'Seismic Tremor events force a strategic choice: spend cash for immediate precision laser re-calibration, or restart fast and eat higher defect density for 2 quarters.',
    didYouKnow:
      'After major earthquakes in Pacific semiconductor corridors, teams of engineers often spend 24–72 hours non-stop re-leveling optical columns to sub-micron tolerances.',
  },
  {
    id: 'event_supply_chokepoints',
    tab: 'events',
    title: 'Silicon Supply Chokepoints',
    nickname: 'Tiny Ingredients, Giant Impact',
    analogy:
      'You can own the world’s best bakery, but if the single factory making pure vanilla extract shuts down, every cake waits.',
    howItWorks:
      'Chipmaking requires hundreds of ultra-pure specialty inputs—excimer laser neon gas, fluorinated etching gases, synthetic quartz masks, and custom photoresists—often concentrated in just a few regions.',
    gameRule:
      'Researching Dual-Source Neon & Resists cuts supply-shock event cash & defect penalties by 40% and reduces geopolitical tension drift.',
    didYouKnow:
      'High-purity neon gas used in deep-UV lithography lasers is typically captured as a trace byproduct from giant industrial air-separation plants connected to steelworks.',
  },
  {
    id: 'event_subsidy_acts',
    tab: 'events',
    title: 'Industrial Silicon Subsidy Acts',
    nickname: 'Public Co-Investment',
    analogy:
      'Governments treat leading-edge fabs like modern railroads or electrical grids—vital national infrastructure worth co-funding.',
    howItWorks:
      'Sovereign grant programs, investment tax credits, and R&D consortiums help offset the multi-billion-dollar upfront capital needed to break ground on new cleanrooms and workforce pipelines.',
    gameRule:
      'Unlock Industrial Fab Subsidies for an instant +$55M grant and -12% build costs, and watch for National Silicon Resilience Grant events.',
    didYouKnow:
      'Publicly funded semiconductor research consortiums since the late 1980s helped standardize 300mm wafer sizes, safety protocols, and early EUV light-source breakthroughs.',
  },
  {
    id: 'event_grid_stability',
    tab: 'events',
    title: 'Grid Stability & Micro-Sags',
    nickname: 'The 40-Millisecond Flicker',
    analogy:
      'Your home lights barely blink during a storm, yet that tiny flicker is enough to freeze a robotic wafer arm mid-step.',
    howItWorks:
      'Precision plasma chambers and vacuum pumps drop out if voltage dips even 15% for a fraction of a second. Dedicated microgrids, dual substation feeds, and battery buffers bridge those milliseconds.',
    gameRule:
      'Maintain Power Supply >= Power Demand and research Dedicated Clean Microgrid (+35% power) to weather summer brownouts and typhoons unscathed.',
    didYouKnow:
      'A single unbuffered voltage sag lasting less than one-tenth of a second can scrap tens of millions of dollars’ worth of half-finished silicon wafers across a megafab.',
  },
  {
    id: 'event_cleanroom_control',
    tab: 'events',
    title: 'Cleanroom Contamination Control',
    nickname: 'Hunting Rogue Atoms',
    analogy:
      'Forensic detectives using electron beams to trace a single microscopic speck of metal back to one worn O-ring inside a pump.',
    howItWorks:
      'When an excursion appears on wafer defect maps (wafer signatures like rings, streaks, or edge clusters), yield engineers cross-reference tool logs to isolate the exact chamber or seal responsible.',
    gameRule:
      'Photoresist and Cleanroom Excursion events reward proactive maintenance with cleaner post-purge yield bonuses, while deferring repairs spikes defects.',
    didYouKnow:
      'Wafer defect maps often reveal the culprit at a glance: a spiral pattern points to a spin-coater nozzle, while an outer-ring halo often hints at a plasma etch edge-ring wear issue.',
  },
];

export const FABIPEDIA_BY_ID: Record<string, FabipediaEntry> = Object.fromEntries(
  FABIPEDIA_ENTRIES.map((e) => [e.id, e]),
);
