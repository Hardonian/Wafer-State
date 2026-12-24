export type FabipediaTab =
  | 'buildings'
  | 'tech'
  | 'regions'
  | 'events'
  | 'corps_space'
  | 'silicon_supply';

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
  { id: 'corps_space', label: 'Corps, Defense & Space' },
  { id: 'silicon_supply', label: 'Silicon, Supply & Shadow' },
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

  // ==================== CORPS, DEFENSE & SPACE (14) ====================
  {
    id: 'corp_foundry_ecosystem',
    tab: 'corps_space',
    title: 'Foundry vs. Fabless Ecosystem',
    nickname: 'Chefs vs. Recipe Designers',
    analogy:
      'Fabless AI designers draw brilliant blueprints (recipes), while pure-play foundries operate the multi-billion-dollar kitchens that actually bake the silicon.',
    howItWorks:
      'Splitting chip design from physical fabrication lets cloud and AI architects focus on transistor logic while foundries pool orders across dozens of clients to keep massive 24/7 cleanrooms fully utilized.',
    gameRule:
      'Sign quarterly rush orders, co-funded R&D pacts, and cross-licenses with AI buyers and partner foundries to boost cash, R&D, and attitude.',
    didYouKnow:
      'The pure-play foundry business model pioneered in the late 1980s enabled hundreds of innovative chip startups to launch flagship silicon without spending $15 billion on a factory first.',
  },
  {
    id: 'corp_optics_monopoly',
    tab: 'corps_space',
    title: 'Precision Optics Bottlenecks',
    nickname: 'The World’s Flattest Mirrors',
    analogy:
      'If only one master watchmaker on Earth can grind the tiniest jewel gear, every clockmaker waits politely in line for their turn.',
    howItWorks:
      'Extreme-ultraviolet lithography relies on multi-layer molybdenum-silicon Bragg mirrors polished to sub-atomic smoothness by specialized optical houses with decades of proprietary metrology.',
    gameRule:
      'Buying a 30%+ minority stake in Vanguard Litho unlocks a Supplier Priority Lock (-8% defect density); full acquisition grants -14% defects & +12 R&D/quarter.',
    didYouKnow:
      'Each EUV scanner contains over 100,000 precision parts shipped in multiple jumbo cargo jets and takes weeks of calibrated laser alignment inside the cleanroom to commission.',
  },
  {
    id: 'corp_espionage',
    tab: 'corps_space',
    title: 'Industrial Espionage & IP Theft',
    nickname: 'Stealing the Secret Sauce',
    analogy:
      'Sneaking a camera into a rival bakery’s oven room to copy exact temperatures and baking times—risky, fast, and explosive if caught.',
    howItWorks:
      'In chipmaking, the real competitive moat lives in thousands of process recipe parameters (etch times, gas mixes, reticle OPC corrections). Unauthorized exfiltration triggers criminal trade-secret prosecutions and export bans.',
    gameRule:
      'Covert Ops let you headhunt architects, run blueprint recon, leak defect reports, or sabotage calibration—raising Suspicion (0–100). Detection triggers fines, hostility, and Tension spikes.',
    didYouKnow:
      'Modern cleanrooms use air-gapped recipe networks, zero-USB tool ports, and watermarked wafer test structures to trace leaked lithography layouts back to the exact workstation.',
  },
  {
    id: 'corp_counter_intel',
    tab: 'corps_space',
    title: 'Counter-Intel Honeytraps',
    nickname: 'Decoy Blueprints',
    analogy:
      'Leaving a fake treasure map on the table with slightly wrong compass numbers so any intruder reveals themselves the moment they follow it.',
    howItWorks:
      'Security teams embed subtly altered canary files and synthetic defect logs inside tiered access zones, catching unauthorized queries before real 2nm recipes leave the building.',
    gameRule:
      'Running Counter-Intel Honeytrap carries zero detection risk, cools Suspicion by -16, grants +10 R&D defense insight, and doubles quarterly suspicion decay for 4 quarters.',
    didYouKnow:
      'Hardware "canary" circuits—tiny unused logic signatures etched in wafer scribe lines—allow forensic labs to prove chip IP ownership under an electron microscope.',
  },
  {
    id: 'corp_antitrust_ma',
    tab: 'corps_space',
    title: 'Antitrust & Semiconductor M&A',
    nickname: 'Buying the Competition',
    analogy:
      'Acquiring a rival bakery gives you their ovens overnight—until city regulators step in to make sure bread prices stay fair.',
    howItWorks:
      'Cross-border semiconductor mergers require antitrust clearance from multiple national trade commissions; distressed targets trade at lower valuations, while hostile bids demand steep shareholder premiums.',
    gameRule:
      'Buy 15% minority stakes for quarterly dividends, depress valuations with PR leaks, or acquire 3+ corps (incl. 1 Foundry) at >=30% market share to win Corporate Takeover Dominance!',
    didYouKnow:
      'Several multi-billion-dollar semiconductor mergers over the past decade collapsed solely because a single major trading bloc withheld antitrust clearance past the deal deadline.',
  },
  {
    id: 'corp_poison_pill',
    tab: 'corps_space',
    title: 'Poison Pill & Sovereign Veto',
    nickname: 'Anti-Raider Shields',
    analogy:
      'A Poison Pill floods the boardroom with extra voting tickets so a hostile raider can’t buy a majority; a Sovereign Veto calls the national referee to blow the whistle.',
    howItWorks:
      'Shareholder rights plans (Poison Pills) let existing owners buy discounted shares to dilute hostile bidders, while national security investment review panels can block foreign takeovers of strategic fabs.',
    gameRule:
      'If a Hostile Bidder raids your foundry when cash dips low, trigger a Poison Pill (cash + brief dilution) or invoke a Sovereign Veto (free cash, +10 Tension).',
    didYouKnow:
      'Strategic chip foundries are frequently classified as critical national infrastructure alongside power grids and defense aerospace, giving host governments broad merger veto powers.',
  },
  {
    id: 'corp_vertical_integration',
    tab: 'corps_space',
    title: 'Vertical Supply Integration',
    nickname: 'Owning the Farm & Kitchen',
    analogy:
      'Instead of hoping flour and butter arrive on time during a storm, you buy the wheat mill and dairy farm yourself.',
    howItWorks:
      'Owning upstream ingot pullers, specialty gas refiners, or packaging substrate lines insulates a megafab from spot-price spikes and guarantees first allocation during global shortages.',
    gameRule:
      'Lock 30%+ equity in Optics/Supply corps for Supplier Priority Locks, or invest CapEx in Supply & Logistics to vertically integrate critical materials for zero disruption risk.',
    didYouKnow:
      'Even the largest foundries rarely vertically integrate every step because each upstream niche—from neon purification to synthetic quartz—requires decades of specialized chemical engineering.',
  },
  {
    id: 'defense_trusted_foundry',
    tab: 'corps_space',
    title: 'Trusted Foundry Clearance',
    nickname: 'Vault-Cleared Cleanrooms',
    analogy:
      'A high-security bank vault built inside a chip factory—guaranteed chain of custody from raw silicon sand to sealed aircraft board.',
    howItWorks:
      'Defense accreditation requires background-cleared engineers, tamper-evident mask handling, and verifiable domestic supply chains so critical avionics and satellites contain zero hidden hardware trojans.',
    gameRule:
      'Upgrading Trusted Foundry Clearance (Tier 1–3) pays steady high-margin quarterly contracts and adds a Tariff Shield, while slightly slowing commercial R&D and raising rival bloc Tension.',
    didYouKnow:
      'Defense chips often remain in production on proven, ruggedized nodes for 15 to 25 years—far longer than the 2-year lifecycle of a flagship consumer smartphone processor.',
  },
  {
    id: 'defense_rad_hard',
    tab: 'corps_space',
    title: 'Radiation-Hardened (Rad-Hard) Silicon',
    nickname: 'Cosmic-Armored Chips',
    analogy:
      'Building a submarine hull around every tiny transistor so high-energy space particles bounce off without flipping a 1 into a 0.',
    howItWorks:
      'Rad-hard designs use silicon-on-insulator (SOI) substrates, wider guard rings, and triple-modular redundancy (voting across three identical circuits) to survive intense ionizing radiation.',
    gameRule:
      'Unlocks high-margin Defense Rad-Hard Processor SKUs and boosts Orbital Launch reliability when paired with Space Era technologies.',
    didYouKnow:
      'Deep-space spacecraft often run rad-hard processors with larger, sturdier transistors specifically because bigger electrical charge wells are far harder for cosmic rays to accidentally flip.',
  },
  {
    id: 'space_cosmic_rays',
    tab: 'corps_space',
    title: 'Single-Event Upsets (Cosmic Rays)',
    nickname: 'Space Bit-Flips',
    analogy:
      'A subatomic billiard ball flying from a distant supernova smacks into a memory cell and flips a digital switch mid-calculation.',
    howItWorks:
      'When high-energy protons or heavy ions pass through silicon, they leave an ionized trail of electrons that can flip SRAM bits (soft error) or trigger destructive latch-up if unprotected.',
    gameRule:
      'Researching Rad-Hard Laser Comms trims radiation defect rates (-6%) and raises Orbital Launch mission reliability by +14%.',
    didYouKnow:
      'Cosmic-ray bit-flips happen even on Earth—large AI datacenters use error-correcting code (ECC) memory specifically to catch and fix spontaneous cosmic bit-flips every day.',
  },
  {
    id: 'space_leo_constellations',
    tab: 'corps_space',
    title: 'LEO Satellite Constellations',
    nickname: 'Orbiting Silicon Fleets',
    analogy:
      'A swarm of toaster-sized flying routers circling just 550 kilometers overhead, beaming laser internet across oceans and poles.',
    howItWorks:
      'Low-Earth Orbit (LEO) constellations rely on thousands of compact phased-array beamforming chips and optical inter-satellite laser links engineered for extreme thermal cycling between sunlight and shadow.',
    gameRule:
      'Researching LEO Satellite Silicon opens the Space & Orbital Era, activates the orbital starfield skybox in 3D view, and starts recurring 4-quarter Launch Windows.',
    didYouKnow:
      'Satellites in Low-Earth Orbit swing between +120 °C in direct sunlight and -100 °C in Earth’s shadow roughly 16 times every single day.',
  },
  {
    id: 'space_microgravity',
    tab: 'corps_space',
    title: 'Microgravity Crystal Growth',
    nickname: 'Zero-G Perfect Ingots',
    analogy:
      'On Earth, hot soup swirls in a pot; in weightless orbit, molten silicon sits completely still and freezes into a nearly flawless crystal.',
    howItWorks:
      'Gravity-driven thermal convection creates microscopic dopant striations and crystal flaws in terrestrial Czochralski silicon boules. Growing seed crystals in microgravity suppresses convection for ultra-uniform lattices.',
    gameRule:
      'Unlocking Microgravity Crystal Growth slashes campus-wide defect density by a massive -22%, making 2nm and 1.4nm High-NA yields dramatically easier to hold.',
    didYouKnow:
      'Experiments aboard orbital research stations have demonstrated dramatically more uniform semiconductor and optical fiber crystals when gravity-driven buoyancy currents vanish.',
  },
  {
    id: 'space_launch_windows',
    tab: 'corps_space',
    title: 'Orbital Launch Windows & Scrubs',
    nickname: 'Catching the Orbital Bus',
    analogy:
      'Launching a rocket is like throwing a ball onto a moving carousel—you can only throw during the exact window when the target lines up, and high winds can force a pause.',
    howItWorks:
      'Orbital plane alignment, upper-atmosphere wind shear, and cryogenic propellant loading dictate strict launch windows. Weather scrubs and sensor checks delay missions to protect billion-dollar payloads.',
    gameRule:
      'Launch Windows open every 4 quarters once LEO Silicon is unlocked. Partnering with Aegis Orbital and unlocking Rad-Hard Comms raises mission success up to 97%.',
    didYouKnow:
      'Even a tiny valve telemetry anomaly 10 seconds before liftoff automatically triggers a safe pad abort, pushing a launch into the next orbital alignment window.',
  },
  {
    id: 'space_orbital_datacenter',
    tab: 'corps_space',
    title: 'Orbital AI Datacenters',
    nickname: 'Solar-Powered Space Brains',
    analogy:
      'Moving giant AI compute racks above the clouds where 24/7 uninterrupted sunlight powers panels and deep space radiates heat away.',
    howItWorks:
      'Concept orbital compute nodes pair continuous solar arrays with large infrared thermal-radiator wings and optical laser downlinks, bypassing terrestrial grid and municipal water limits.',
    gameRule:
      'Research Orbital AI Datacenter and complete 2 successful Orbital Core Launches at >=72% wafer yield to claim Space Hegemony Victory!',
    didYouKnow:
      'In the vacuum of space there is no air for fans to blow—every watt of chip heat must be conducted via liquid loops into giant glowing infrared radiator panels.',
  },

  // ==================== SILICON, SUPPLY & SHADOW (14) ====================
  {
    id: 'm4_characters_diplomacy',
    tab: 'silicon_supply',
    title: 'Executive & Ministerial Diplomacy',
    nickname: 'The People Behind the Silicon',
    analogy:
      'Semiconductors run on physics, yet treaties, export permits, and merger approvals still come down to trust and leverage between real decision-makers.',
    howItWorks:
      'Foundry CEOs, trade ministers, board fixers, and intelligence chiefs balance industrial jobs, national security, and quarterly earnings—remembering favors and reacting sharply to leaks.',
    gameRule:
      'Open the People tab to host summits (+Affinity & +Leverage), cash favors for -10 Tension / bridge cash / R&D, or vet loyalty to prevent whistleblowers.',
    didYouKnow:
      'Major semiconductor trade summits routinely bring together heads of state, central bankers, and cleanroom engineers around the same negotiating table.',
  },
  {
    id: 'm4_scientists_rd',
    tab: 'silicon_supply',
    title: 'Principal Scientists & Trade Secrets',
    nickname: 'Star Inventors & Burnout',
    analogy:
      'World-class researchers love publishing breakthroughs for fame—locking their work in a secret vault protects your lead, yet makes rivals try even harder to poach them.',
    howItWorks:
      'Key breakthroughs in EUV optics, microfluidics, and tensor compilers often hinge on small teams of principal architects. Sustainable pacing and sabbaticals prevent burnout and attrition.',
    gameRule:
      'Recruit specialists in People -> Scientists, assign them to Cleanroom, Brain Lab, or Sabbatical, and choose between Publishing Open Papers (+grants/-tension) or Classifying Trade Secrets (+R&D moat).',
    didYouKnow:
      'Publishing fundamental physics papers at flagship international chip conferences helps foundries recruit top PhDs even while keeping exact factory manufacturing recipes strictly secret.',
  },
  {
    id: 'm4_gpu_binning',
    tab: 'silicon_supply',
    title: 'Die Binning & Core Harvesting',
    nickname: 'Turning Bruised Apples Into Cider',
    analogy:
      'If one tiny bruise lands on an 8-slice apple pie, you don’t throw away the whole pie—you trim the bruised slice and sell a spotless 6-slice pie!',
    howItWorks:
      'Because giant AI GPUs (600–800 mm²) suffer high probability of hitting at least one random cleanroom defect under Murphy physics, fabs fuse off defective shader cores and bin chips into Flagship (100%), Pro (85%), Mainstream (65%), and Budget (45%) SKUs.',
    gameRule:
      'In Silicon & SKUs, choose node, die area, 3D chiplet layout, and HBM memory—the live Die-Binning Matrix computes exact Flagship/Pro/Mainstream/Budget harvest percentages from your live defect density.',
    didYouKnow:
      'Chiplet designs cut one giant die into smaller tiles so a defect only ruins a tiny chiplet instead of the entire processor—multiplying usable silicon per wafer.',
  },
  {
    id: 'm4_sku_lifecycle',
    tab: 'silicon_supply',
    title: 'SKU Lifecycles & Benchmark Crowns',
    nickname: 'Launch Hype to Clearance Bin',
    analogy:
      'A flagship sports car commands huge markups in year one, steady sales in year two, and steep discounts once the next model rolls out.',
    howItWorks:
      'Hardware products cycle through Launch Hype, Peak Demand, Oversupply, and End-of-Life. Holding the Benchmark Crown lets a foundry charge premium MSRP without losing volume.',
    gameRule:
      'Monitor your SKU phases in Silicon & SKUs, adjust MSRP and customer allocation (Cloud/Consumer/Defense/Space), and retire aging lines to avoid cannibalization.',
    didYouKnow:
      'Foundries plan new chip architectures 3–4 years ahead of launch so fresh flagship products arrive right as older lines enter oversupply.',
  },
  {
    id: 'm4_hbm_memory',
    tab: 'silicon_supply',
    title: 'High-Bandwidth Memory (HBM) Stacks',
    nickname: 'Turbo Memory Skyscrapers',
    analogy:
      'An AI GPU without HBM is like a Formula 1 engine sipping fuel through a coffee straw—stacking memory cubes right next to the GPU opens a 10-lane firehose.',
    howItWorks:
      'HBM vertically stacks 8 to 16 ultra-thin DRAM dies connected by thousands of microscopic Through-Silicon Vias (TSVs) and sits millimeters away from the GPU on a silicon interposer.',
    gameRule:
      'Datacenter GPUs and AI Tensor Accelerators rely on HBM Stacks in Supply & Logistics. If HBM supplies disrupt without a stockpile, HBM GPU margins drop 35%!',
    didYouKnow:
      'A single modern AI accelerator package can hold over 1,000 millimeters of stacked DRAM silicon shaved thinner than half a sheet of paper.',
  },
  {
    id: 'm4_supply_chain',
    tab: 'silicon_supply',
    title: 'Upstream Critical Materials',
    nickname: 'The 8-Ingredient Recipe',
    analogy:
      'Building a microchip takes 8 ultra-pure pantry staples—from molten quartz bowls to atomic mirrors—and running out of even one stalls the whole factory.',
    howItWorks:
      'Semiconductor purity is measured in "nines": electronic-grade silicon ingots reach 99.9999999% (9N) purity—fewer than one foreign atom per billion silicon atoms.',
    gameRule:
      'Manage all 8 material channels in Supply & Logistics: switch suppliers for purity vs. cost, qualify Dual-Sourcing (-65% disruption risk), build Stockpiles, sign Offtake discounts, or Vertically Integrate.',
    didYouKnow:
      'The ultra-pure quartz sand used to make crucibles for melting silicon ingots comes from only a handful of geologically rare high-purity mines on Earth.',
  },
  {
    id: 'm4_logistics_lanes',
    tab: 'silicon_supply',
    title: 'Air, Ocean & Secure Rail Lanes',
    nickname: 'Moving Billion-Dollar Cargo',
    analogy:
      'Shipping fresh sushi goes by express jet, bulk canned goods go by cargo ship, and armored gold bars ride guarded rail convoys.',
    howItWorks:
      'High-value finished AI wafers and GPUs frequently fly in temperature- and shock-monitored air cargo containers, while heavy bulk chemical reagents travel via climate-controlled ocean freight.',
    gameRule:
      'Pick your active Transit Lane in Supply & Logistics to trade quarterly freight cost against market-share speed, port-strike exposure, and customs hold risk.',
    didYouKnow:
      'A single pallet of completed leading-edge 300mm wafers can easily weigh under 100 kilograms yet carry a finished market value exceeding $10 million.',
  },
  {
    id: 'm4_foup_pods',
    tab: 'silicon_supply',
    title: 'FOUP Nitrogen Pods & ESD Shielding',
    nickname: 'Mini Cleanroom Suitcases',
    analogy:
      'Instead of keeping an entire cargo plane spotless, wafers travel inside pressurized miniature cleanroom suitcases filled with dry nitrogen.',
    howItWorks:
      'Front Opening Unified Pods (FOUPs) seal 25 wafers against humidity, oxidation, vibration, and electrostatic discharge (ESD) while gliding along overhead factory tracks and inter-fab shuttles.',
    gameRule:
      'Upgrading FOUP & ESD Shipping Pods (Tier 1 → 3) permanently lowers transit defect loss across all lanes.',
    didYouKnow:
      'A static electricity spark far too tiny for a human fingertip to feel (under 50 volts) can vaporize nanoscale transistor gates inside an unprotected chip.',
  },
  {
    id: 'm4_backroom_deals',
    tab: 'silicon_supply',
    title: 'Shadow Diplomacy & Backroom Deals',
    nickname: 'Off-the-Record Handshakes',
    analogy:
      'Shortcuts through dark alleys can save an hour in traffic—unless a patrol car spots you halfway down the block.',
    howItWorks:
      'In high-stakes industrial competition, firms face temptations like shell-company routing, quiet subsidy swaps, non-poach understandings, and aggressive benchmark leaks—all carrying severe regulatory exposure.',
    gameRule:
      'Execute Backroom Deals for emergency cash, waivers, or rival stock hits while monitoring Audit Exposure (0–100). Crossing 58+ Heat risks an explosive public Hearing!',
    didYouKnow:
      'Export compliance agencies use serial-number telemetry, customs manifest analytics, and forensic chip tear-downs to trace diverted shipments back through multi-layer shell distributors.',
  },
  {
    id: 'm4_whistleblower_audits',
    tab: 'silicon_supply',
    title: 'Whistleblowers & Audit Tribunals',
    nickname: 'When the Ledger Leaks',
    analogy:
      'Every secret deal adds weight to a glass shelf—and one unhappy insider with a thumb drive can shatter it overnight.',
    howItWorks:
      'High audit exposure combined with low executive loyalty invites formal antitrust or export-control subpoenas, resulting in steep fines, license suspensions, and market-share erosion.',
    gameRule:
      'Keep Audit Heat below 55 using NDA Hush Settlements, Security Chief favors, and Loyalty Vetting—or stay strictly above-board for zero tribunal risk.',
    didYouKnow:
      'Corporate compliance programs in modern fabs often run independent ethics hotlines specifically to resolve quality or export issues internally before they escalate into international sanctions.',
  },
  {
    id: 'm4_silicon_ingots',
    tab: 'silicon_supply',
    title: 'Czochralski Silicon Crystal Pulling',
    nickname: 'Spinning Glass Candy Into Silicon',
    analogy:
      'Dipping a tiny crystal seed into glowing molten silicon and slowly pulling it upward while twisting—like drawing a giant 300mm icicle of pure atomic lattice.',
    howItWorks:
      'A rotating seed crystal draws a single continuous cylindrical silicon ingot (boule) out of a 1,425 °C quartz crucible, which is then diamond-wire sliced and polished into mirror-flat wafers.',
    gameRule:
      'Higher purity silicon ingot suppliers keep baseline defect density lower across every lithography bay.',
    didYouKnow:
      'A finished 300mm polished silicon wafer is flatter than any optical telescope mirror of its size—varying by less than a few nanometers across its entire surface.',
  },
  {
    id: 'm4_chiplet_interposers',
    tab: 'silicon_supply',
    title: 'Silicon & Glass Interposers',
    nickname: 'Microscopic Circuit Highways',
    analogy:
      'A tiny multi-lane glass expressway sitting directly beneath multiple chiplets so GPU cores and HBM memory talk at blinding speed.',
    howItWorks:
      'Organic substrates cannot pack wires densely enough for thousands of parallel HBM lanes, so 2.5D packaging places a finely etched silicon or ultra-flat glass interposer between the dies and the motherboard.',
    gameRule:
      'Selecting 2.5D Interposer or 3D Hybrid Chiplet layout in Silicon & SKUs shrinks effective die area, raising Flagship & Pro bin yields.',
    didYouKnow:
      'Next-generation glass core substrates resist thermal warping far better than plastic organic boards, allowing much larger multi-GPU AI super-packages.',
  },
  {
    id: 'm4_rma_quality',
    tab: 'silicon_supply',
    title: 'Burn-In Testing & RMA Buffers',
    nickname: 'Stress-Testing Before Shipping',
    analogy:
      'Running a new racecar engine hot on a test stand before handing the keys to the customer so weak parts fail at the factory, not on race day.',
    howItWorks:
      'Early-life "infant mortality" failures follow a bathtub curve. High-temperature burn-in ovens weed out marginal chips before shipment, reducing costly field returns (RMAs).',
    gameRule:
      'Maintaining a healthy RMA/warranty buffer protects SKU margins from surprise recall drag while keeping hyperscaler trust high.',
    didYouKnow:
      'Datacenter operators track "silent data corruption" across millions of CPUs—even a 1-in-10,000 flaky transistor can trigger costly fleet-wide hardware recalls.',
  },
  {
    id: 'm4_benchmark_wars',
    tab: 'silicon_supply',
    title: 'Benchmark Crowns & Compiler Moats',
    nickname: 'Software Makes Silicon Sing',
    analogy:
      'Even the fastest grand piano sounds clumsy without a great pianist—compilers and tensor kernels unlock the true speed hiding inside raw transistors.',
    howItWorks:
      'AI and GPU performance depends equally on hardware transistor density and software compiler stacks that keep thousands of matrix cores fed without waiting on memory.',
    gameRule:
      'Recruiting an AI/Tensor Compiler Lead boosts AI GPU & Accelerator revenue and helps clinch the Benchmark Crown (+18% SKU revenue & market share!).',
    didYouKnow:
      'A clever compiler update alone can frequently speed up AI inference on the exact same physical GPU chip by 20–40% overnight.',
  },
];

export const FABIPEDIA_BY_ID: Record<string, FabipediaEntry> = Object.fromEntries(
  FABIPEDIA_ENTRIES.map((e) => [e.id, e]),
);
