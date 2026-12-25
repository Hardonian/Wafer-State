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
      'Starts with $195M cash, high talent (64), 11% market share, +16% R&D speed, and -9% defect density, balanced by quake/typhoon risk and +1.3/qtr tension drift.',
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
      'Starts with $265M cash, -12% build costs, and +25% power output (MW), offset by -19% UPW water yield (ML/day), -18% cooling efficiency, and frequent drought events.',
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
      'Starts with $224M cash, +20% cooling, +18% UPW output (ML/day), and +16% power capacity (MW) with -3% upkeep, balanced by starting talent 48, 8% market share, +5% build cost, and -6% R&D speed.',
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
      'Researching Rad-Hard Laser Comms trims radiation defect rates (-6%), cools tension (-0.5/qtr), adds +4% share cap, and raises Orbital Launch mission reliability by +14%.',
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
      'Researching LEO Satellite Silicon opens the Space & Orbital Era (+8% R&D speed, +4% share cap), activates the orbital starfield skybox in 3D view, and starts recurring 4-quarter Launch Windows.',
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
      'Keep Audit Heat below 58 using NDA Hush Settlements (3Q cooldown), Security Chief favors ($8M filing fee), and Loyalty Vetting—or stay strictly above-board for zero tribunal risk.',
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

  // ==================== MACRO-ECONOMY, CYCLES & DOCTRINES (12 -> 68 TOTAL) ====================
  {
    id: 'm5_bullwhip_effect',
    tab: 'silicon_supply',
    title: 'The Semiconductor Bullwhip Effect',
    nickname: 'Wave-Pool Over-Ordering',
    analogy:
      'When a store runs slightly low on umbrellas during one rainy weekend, every distributor panics and orders triple—flooding the warehouse right as the sun comes back out.',
    howItWorks:
      'Because fabricating a wafer takes 3–4 months and building a new fab takes 3 years, small consumer demand ripples get amplified up the supply chain into dramatic shortages followed by painful surpluses.',
    gameRule:
      'Watch the Macro Forecast Band in the World Wire bar! Time big Litho Bay expansions before AI/Mobile booms and hold cash buffers before Post-Boom Inventory Gluts.',
    didYouKnow:
      'Global semiconductor revenue has historically oscillated between +25% boom years and -10% inventory corrections roughly every 3 to 5 years.',
  },
  {
    id: 'm5_inventory_glut',
    tab: 'silicon_supply',
    title: 'Post-Boom Inventory Gluts',
    nickname: 'Chip Winter Bargains',
    analogy:
      'When everyone buys two extra winter coats during a blizzard, clothing shops slash prices all spring—and well-funded buyers scoop up struggling stores cheap.',
    howItWorks:
      'During an inventory correction, cloud and consumer OEMs burn through stockpiled chips instead of placing new wafer starts, driving spot prices down and pressuring heavily indebted foundries.',
    gameRule:
      'During Post-Boom Inventory Glut quarters, wafer revenue softens (-15%), yet upstream material spot costs drop and distressed AI rivals become far cheaper M&A takeover targets!',
    didYouKnow:
      'Counter-cyclical CapEx—investing in cleanroom shells during a chip downturn so fresh capacity comes online right as demand rebounds—is a classic hallmark of winning foundries.',
  },
  {
    id: 'm5_capex_opex',
    tab: 'silicon_supply',
    title: 'CapEx vs. OpEx in Megafabs',
    nickname: 'Buying the Oven vs. Paying the Electric Bill',
    analogy:
      'CapEx is the giant upfront check to buy a restaurant’s ovens and marble counters; OpEx is the monthly rent, electricity, flour, and chef salaries.',
    howItWorks:
      'Semiconductor fabrication is among the most capital-intensive industries on Earth: depreciation on multi-hundred-million-dollar scanners dominates cost per wafer, demanding >80% fab utilization.',
    gameRule:
      'Build costs reflect CapEx (affected by interest rates & subsidies), while quarterly upkeep reflects OpEx. Never overbuild Litho Bays faster than your utilities and cash reserves can sustain.',
    didYouKnow:
      'Outfitting a single state-of-the-art 300mm cleanroom with EUV scanners, etchers, and metrology tools can require over $20 billion in upfront CapEx before shipping wafer #1.',
  },
  {
    id: 'm5_learning_curve',
    tab: 'silicon_supply',
    title: 'Yield Learning Curves',
    nickname: 'Practice Makes Spotless Silicon',
    analogy:
      'Your first batch of sourdough bread comes out lopsided; by batch eight you know the exact humidity, oven draft, and timing to bake golden loaves every time.',
    howItWorks:
      'Every new process node launches with higher early defect rates. Quarter by quarter, yield engineers refine lithography dose, plasma etch uniformity, and defect inspection rules until yield plateaus above 80–90%.',
    gameRule:
      'Staying on a process node steadily grows your Process Maturity bonus (cutting defect density up to 28%; twice as fast once AI Wafer Defect Analytics is researched).',
    didYouKnow:
      'Foundries track "yield ramp velocity"—how many months it takes a new node to climb from 50% early pilot yield to 80%+ mass-production yield—as their single sharpest competitive metric.',
  },
  {
    id: 'm5_industrial_policy',
    tab: 'silicon_supply',
    title: 'Sovereign Industrial Policy',
    nickname: 'Nations Betting on Silicon',
    analogy:
      'Countries view leading-edge fabs like modern shipyards or power grids—strategic pillars worth backing with multi-billion-dollar grants and tax credits.',
    howItWorks:
      'Governments deploy capital grants, investment tax credits, R&D consortium funding, and defense procurement guarantees to anchor advanced chip manufacturing inside allied borders.',
    gameRule:
      'Sovereign Subsidy Waves periodically cut CapEx build costs by -10%, while Trusted Foundry Defense tiers trade steady government contracts against rival bloc tension.',
    didYouKnow:
      'Industrial policy grants rarely cover 100% of a fab’s cost—they typically fund 15–30% of upfront shell and tool CapEx to tip site-selection math toward a region.',
  },
  {
    id: 'm5_antitrust_breakups',
    tab: 'silicon_supply',
    title: 'Antitrust Scrutiny & Remedies',
    nickname: 'Keeping the Playing Field Open',
    analogy:
      'If one team buys every referee and stadium in the league, the commissioner steps in with strict rules—or forces them to sell off teams.',
    howItWorks:
      'Competition authorities evaluate horizontal mergers (foundry buying foundry) and vertical lock-ins (foundry buying sole optics supplier) to prevent monopoly pricing or supply foreclosure.',
    gameRule:
      'Hostile takeovers of rival foundries and optics monopolists add diplomatic/antitrust tension, and aggressive acquirers like ByteForge Fab may raid distressed firms.',
    didYouKnow:
      'To win merger approval, chip companies often sign legally binding behavioral remedies promising to keep supplying rivals on fair, non-discriminatory terms for 5–10 years.',
  },
  {
    id: 'm5_strategic_stockpiles',
    tab: 'silicon_supply',
    title: 'Strategic Material Stockpiles',
    nickname: 'The Cleanroom Rainy-Day Pantry',
    analogy:
      'Keeping extra jars of specialty spices in the basement costs a tiny bit of shelf rent—until a storm closes the roads and you’re the only kitchen still cooking.',
    howItWorks:
      'Fabs balance "just-in-time" lean inventory against "just-in-case" buffer reserves of neon, specialty photoresists, quartz crucibles, and HBM stacks to survive supplier bids and port strikes.',
    gameRule:
      'Maintain 2–6 quarters of material buffer in Supply & Logistics. Stockpiles automatically absorb upstream disruptions before your bays stall!',
    didYouKnow:
      'Some advanced EUV photoresists have strict cold-chain shelf lives of just a few months—meaning fabs must rotate stockpiles constantly rather than hoarding indefinitely.',
  },
  {
    id: 'm5_interest_rates',
    tab: 'silicon_supply',
    title: 'Interest Rates & Fab Financing',
    nickname: 'The Cost of Borrowing Billions',
    analogy:
      'When mortgage rates climb from 3% to 7%, building a new house suddenly costs way more every month—the same math applies to $15-billion fabs.',
    howItWorks:
      'Foundries finance megafab construction and M&A acquisitions through corporate bonds, syndicated loans, and customer prepayments. Rising interest rates raise hurdle rates for new capacity.',
    gameRule:
      'Macro Interest Rates (2.5%–7.5%) scale campus construction costs, M&A takeover financing, and the one-time +$90M Emergency Bridge Loan (6 quarters); expand aggressively when rates are low or a Sovereign Subsidy Wave is active!',
    didYouKnow:
      'During tight rate cycles, hyperscaler cloud buyers sometimes pre-pay billions in cash deposits directly to foundries to guarantee dedicated wafer capacity years in advance.',
  },
  {
    id: 'm5_price_wars',
    tab: 'silicon_supply',
    title: 'Price Wars & Fab Utilization',
    nickname: 'Keeping the Ovens Running',
    analogy:
      'An airline would rather sell an empty seat for half price than fly it empty—because the fuel bill is already paid either way.',
    howItWorks:
      'Because cleanroom fixed depreciation and HVAC power run 24/7 regardless of orders, Cost Leader foundries slash wafer prices during downturns to keep tools busy, squeezing competitors’ margins.',
    gameRule:
      'When a Cost Leader rival launches a price war on the World Wire, defend your margins by shrinking to leading-edge nodes, boosting yield, or signing Defense/AI contracts.',
    didYouKnow:
      'Mature nodes like 28nm and 40nm often face intense cyclical price competition, whereas leading-edge 3nm and 2nm nodes command strong pricing power due to scarce global capacity.',
  },
  {
    id: 'm5_demand_forecasting',
    tab: 'silicon_supply',
    title: 'Demand Forecasting & Lead Times',
    nickname: 'Steering a Supertanker',
    analogy:
      'A supertanker takes miles to turn after you spin the wheel—so the captain relies on radar far ahead of the bow.',
    howItWorks:
      'Because tool delivery lead times stretch 12–24 months, semiconductor planners combine customer wafer forecasts, channel inventory telemetry, and macro indicators to avoid mistimed expansions.',
    gameRule:
      'Your Quarter-Ahead Macro Forecast confidence grows from 58% up to 94% as you research more technologies and build E-Beam Metrology analytics.',
    didYouKnow:
      'Chipmakers track subtle leading indicators—like substrate order backlogs and OSAT packaging test utilization—months before end-consumer electronics sales visibly slow.',
  },
  {
    id: 'm5_rival_doctrines',
    tab: 'silicon_supply',
    title: 'Corporate Doctrines in Silicon',
    nickname: 'Every Rival Plays a Different Game',
    analogy:
      'One studio chases Oscar masterpieces, another builds budget blockbusters, and a third buys up all the movie theaters.',
    howItWorks:
      'Real semiconductor firms specialize along distinct strategic doctrines: Leading-Edge Pursuers invest heavily in R&D, Cost Leaders squeeze mature nodes, Vertical Monopolists guard choke-point tools, and Defense Hawks serve sovereign aerospace.',
    gameRule:
      'Read each rival’s Doctrine badge on the World Wire to anticipate their next move—and load custom JSON mod packs to remix doctrines anytime!',
    didYouKnow:
      'No single company on Earth manufactures every lithography mirror, photoresist polymer, wafer boule, EDA design tool, and finished processor alone—every doctrine depends on the wider web.',
  },
  {
    id: 'm5_fx_tariffs',
    tab: 'silicon_supply',
    title: 'FX Swings & Tariff Corridors',
    nickname: 'Border Tolls on Tiny Chips',
    analogy:
      'Imagine paying a 15% toll every time an ingredient crosses a bridge—suddenly choosing which side of the river you bake on changes your whole profit.',
    howItWorks:
      'Currency exchange swings and bilateral tariff schedules shift landed chip costs across trading blocs, pushing global foundries to diversify regional footprints and secure multilateral trade accords.',
    gameRule:
      'Macro FX/Tariff indices gently modulate export margins each quarter, while keeping Geopolitical Tension below 45 prevents steep tariff drag.',
    didYouKnow:
      'International trade agreements like the Information Technology Agreement historically kept baseline tariffs on most finished semiconductors near 0%—making modern targeted export controls a historic shift.',
  },

  // ==================== MILESTONE 7 REA DEEP-DIVE ENTRIES (4 -> 72 TOTAL) ====================
  {
    id: 'm7_thermal_throttling',
    tab: 'tech',
    title: 'Thermal Throttling & Chassis TDP',
    nickname: 'Speed Limit When Overheating',
    analogy:
      'A sports car with a tiny radiator can hit 200 mph for ten seconds—then the engine computer cuts throttle so it doesn’t melt.',
    howItWorks:
      'Every laptop, smartphone, or AI server rack has a strict Thermal Design Power (TDP) cooling budget. When a chip’s voltage and clock speed exceed that cooling envelope, on-die thermal sensors automatically drop clock frequency (thermal throttling) to stay below ~95–105 °C.',
    gameRule:
      'In Silicon & SKUs, the live Bottleneck Inspector flags TDP throttling BEFORE tape-out. Cut clock/TDP, unlock Direct-to-Die Liquid Cooling, or recruit a Thermal Engineer to eliminate review penalties.',
    didYouKnow:
      'Dynamic power scales with the square of voltage (P ∝ C·V²·f), so pushing the last 10% of clock speed can easily demand 30–40% more electricity and heat!',
  },
  {
    id: 'm7_driver_ecosystem',
    tab: 'silicon_supply',
    title: 'Drivers, Compilers & Software Ecosystem',
    nickname: 'Teaching Apps to Speak Silicon',
    analogy:
      'A brand-new super-fast kitchen is useless if the recipes are written in a language the chefs can’t read—drivers and compilers translate software into blazing silicon speed.',
    howItWorks:
      'Real-world CPU/GPU benchmark performance depends heavily on kernel compilers, memory schedulers, and hardware drivers that keep compute units fed without stalling on memory or crashing apps.',
    gameRule:
      'Driver Readiness (52%–100%) scales with unlocked R&D technologies and jumps +24% when you recruit the AI/Tensor Compiler Lead—directly lifting press reviews and SKU revenue.',
    didYouKnow:
      'Major GPU and AI accelerator companies frequently employ more software, compiler, and driver engineers than physical transistor layout designers!',
  },
  {
    id: 'm7_brinkmanship_thresholds',
    tab: 'events',
    title: 'Brinkmanship Thresholds & Leverage',
    nickname: 'Red Lines on the Diplomacy Clock',
    analogy:
      'Escalation isn’t a gentle ramp—it’s a staircase with creaky alarm steps. Crossing each threshold unlocks tougher sanctions until trade lanes slam shut.',
    howItWorks:
      'Export-control regimes escalate in discrete tiers: informal watchlists, tariff surcharges, dual-use licensing freezes, and full multilateral embargoes. Diplomatic backchannels and pre-built supply resilience let foundries defuse crises before hitting redlines.',
    gameRule:
      'Watch the labeled notches on Tension (25/45/70/90) and Audit Heat (30/58/85), read the 1-quarter Crisis Radar, and unlock 3rd conditional Leverage choices on Event Cards using Tech, Trade Ministers, or Honeytraps.',
    didYouKnow:
      'Industrial trade ministries often publish 60-to-90-day public comment windows before new semiconductor export rules take effect, giving prepared manufacturers a brief window to reconfigure supply lanes.',
  },
  {
    id: 'm7_deterministic_kernel',
    tab: 'tech',
    title: 'Deterministic Simulation & CRC32 Checksums',
    nickname: 'Bit-Exact Digital Fingerprints',
    analogy:
      'Like sealing a flight-recorder black box with a mathematical wax stamp—if even a single digit changes inside a replay file, the stamp immediately breaks.',
    howItWorks:
      'Wafer State packs its 8×6 campus into contiguous Float32/Uint16/Uint8 typed arrays and signs binary replay snapshots (WFS1 format) with an IEEE 802.3 CRC32 checksum plus an FNV-1a state hash for exact deterministic verification.',
    gameRule:
      'Enable the Perf/Checksum HUD in Settings (or press P) to inspect live tick latency (ms), typed-array buffer size, 3D FPS, Rollback 1 Quarter, and tamper-checked WFS1 binary replay export/import!',
    didYouKnow:
      'Real wafer fabrication equipment uses CRC checksums on every SECS/GEM factory telemetry packet so electrical noise inside a cleanroom can never corrupt a lithography exposure recipe.',
  },

  // ==================== EXPANSION 1: FRONTIER HORIZONS ENTRIES (20 -> 92 TOTAL) ====================
  {
    id: 'exp1_silicon_photonics',
    tab: 'tech',
    title: 'Silicon Photonics Waveguides',
    nickname: 'Light-Speed Wires on a Chip',
    analogy:
      'Swap congested city highways full of hot copper wires for microscopic glass tunnels carrying beams of laser light at near-zero heat.',
    howItWorks:
      'Silicon photonics etches hair-thin optical waveguides directly into silicon-on-insulator wafers, routing infrared light pulses between chips at terabits per second with far lower resistance loss than copper.',
    gameRule:
      'Unlocking Silicon Photonics Waveguides opens the 1.0nm Photonic Angstrom node, boosts 3D packaging throughput +20%, and cuts baseline defect density.',
    didYouKnow:
      'Standard infrared telecommunications lasers (1310 nm and 1550 nm) pass straight through crystalline silicon as if it were clear glass!',
  },
  {
    id: 'exp1_copackaged_optics',
    tab: 'tech',
    title: 'Co-Packaged Optical Switches',
    nickname: 'Terabit Laser Fabric',
    analogy:
      'Instead of mailing letters to a post office across town, every compute die plugs fiber-optic laser links right into its own doorstep.',
    howItWorks:
      'Co-packaged optics (CPO) mounts optical transceiver engines millimeters from AI switch and GPU silicon on the same substrate, slashing datacenter interconnect wattage by up to 50%.',
    gameRule:
      'Unlocks the high-margin Photonic Optical AI Fabric SKU class and adds +14% campus power headroom plus +10% global market share appeal.',
    didYouKnow:
      'At 200+ gigabits per lane, copper traces lose signal integrity after just a few inches—making co-packaged light essential for million-chip AI clusters.',
  },
  {
    id: 'exp1_optical_interposers',
    tab: 'silicon_supply',
    title: 'Optical Silicon Interposers',
    nickname: 'Fiber-Optic Motherboards',
    analogy:
      'A glowing glass chessboard underneath chiplet tiles where pieces whisper to each other using color-coded flashes of light.',
    howItWorks:
      'Optical interposers integrate micrometer-scale ring modulators and grating couplers beneath stacked chiplets, demanding sub-micron thermal and vibration stabilization to keep laser paths aligned.',
    gameRule:
      'Keep active metrology and piezo alignment funded during Act IV to avoid optical waveguide drift penalties.',
    didYouKnow:
      'Wavelength-division multiplexing lets a single microscopic silicon waveguide carry 16 or more separate laser colors simultaneously without interference.',
  },
  {
    id: 'exp1_photonic_clusters',
    tab: 'silicon_supply',
    title: 'Terabit Optical AI Clusters',
    nickname: 'Warehouse-Scale Light Brains',
    analogy:
      'Connecting ten thousand brains so fast that they behave like one seamless super-mind rather than waiting on slow phone lines.',
    howItWorks:
      'Optical circuit switches dynamically rewire rack-to-rack topology in microseconds, eliminating electronic switch hops and maximizing GPU utilization across massive training jobs.',
    gameRule:
      'Pairing Photonic Optical Switches with 1.0nm nodes commands top margins during AI Infrastructure Surge macro phases.',
    didYouKnow:
      'In large AI training runs, interconnect stalls can leave expensive compute cores idle 30–40% of the time—which is why networking silicon rivals compute silicon in value.',
  },
  {
    id: 'exp1_angstrom_litho',
    tab: 'tech',
    title: 'Sub-1nm Angstrom Lithography',
    nickname: 'Carving Atoms with Light',
    analogy:
      'Drawing a blueprint where every single wall is only five to ten atoms thick—close enough that electrons try to teleport straight through.',
    howItWorks:
      'Below 1.4nm, foundries stack complementary vertical transistors (CFETs), wrap atom-thin 2D channel materials, and rely on High-NA EUV multi-patterning plus backside power rails to curb quantum tunneling leakage.',
    gameRule:
      'Both 1.0nm Photonic and 0.7nm Cryo-Quantum nodes qualify for Campaign Victory and earn the highest per-wafer revenue multipliers in the game.',
    didYouKnow:
      'One angstrom (0.1 nm) is roughly the diameter of a single hydrogen atom; silicon atoms in a crystal lattice sit just 2.35 angstroms apart.',
  },
  {
    id: 'exp1_dilution_cryo',
    tab: 'tech',
    title: 'Dilution Cryo-Fridge Loops',
    nickname: 'Colder Than Deep Space',
    analogy:
      'An inverted golden chandelier nested inside vacuum cans that pumps exotic helium isotopes to chill chips 100 times colder than outer space.',
    howItWorks:
      'Closed-loop Helium-3 / Helium-4 dilution refrigerators cool quantum stages down to ~15 milli-Kelvin (0.015 K), suppressing thermal vibrations that scramble delicate quantum states.',
    gameRule:
      'Researching Dilution Cryo-Fridge Loops unlocks the pinnacle 0.7nm Cryo-Quantum node and expands campus cooling capacity by +45%.',
    didYouKnow:
      'Outer space sits at a balmy 2.7 Kelvin from the cosmic microwave background—making working quantum dilution fridges among the coldest places in the known universe.',
  },
  {
    id: 'exp1_quantum_qubits',
    tab: 'tech',
    title: 'Superconducting & Spin Qubits',
    nickname: 'Quantum Co-Processors',
    analogy:
      'Classical bits are light switches (0 or 1); qubits are spinning compass needles pointing across a sphere of probabilities until measured.',
    howItWorks:
      'Fabricating superconducting Josephson junctions or silicon spin qubits inside a cleanroom requires ultra-pure isotopically enriched Silicon-28 wafers so magnetic impurities do not decohere quantum states.',
    gameRule:
      'Unlocks the Cryo-Quantum Hybrid Core hardware class—the highest-margin silicon SKU in Wafer State—with +14% global market share ceiling.',
    didYouKnow:
      'Natural silicon contains ~4.7% Silicon-29 isotopes whose nuclear spin creates tiny magnetic noise; quantum fabs purify wafers to 99.995% Silicon-28.',
  },
  {
    id: 'exp1_quantum_error_correction',
    tab: 'tech',
    title: 'Quantum Error Correction (QEC)',
    nickname: 'Fault-Tolerant Qubit Teams',
    analogy:
      'Like spelling out a radio message using five scouts together so even if static garbles one scout, the squad still delivers the exact word.',
    howItWorks:
      'Surface-code error correction bundles dozens or hundreds of physical qubits alongside high-speed classical decoders to detect bit-flip and phase-flip errors continuously without collapsing the logical answer.',
    gameRule:
      'Strong cleanroom metrology and Cryo-Quantum R&D keep effective defect density low enough to harvest profitable logical qubit cores.',
    didYouKnow:
      'Real-time quantum error decoders must process syndrome measurements in under a single microsecond—requiring ultra-low-latency silicon logic right next to the cryostat.',
  },
  {
    id: 'exp1_cryo_cmos',
    tab: 'silicon_supply',
    title: 'Cryo-CMOS Control Silicon',
    nickname: '4-Kelvin Control Chips',
    analogy:
      'Instead of running ten thousand bulky cables down into a freezer, you move a frost-proof mini-computer right inside the chiller door.',
    howItWorks:
      'Standard transistors shift threshold voltage at cryogenic temperatures; Cryo-CMOS tunes doping profiles so classical control and post-quantum encryption logic runs reliably at 4 Kelvin inside the cryostat.',
    gameRule:
      'Post-Quantum Cryptography events and Helvetia Cryo partnerships reward foundries that invest early in cryogenic thermal engineering.',
    didYouKnow:
      'At 4 Kelvin, copper wire resistance drops dramatically and transistor switching becomes steeper—opening intriguing cryogenic supercomputing regimes.',
  },
  {
    id: 'exp1_neuromorphic_spiking',
    tab: 'tech',
    title: 'Neuromorphic Spiking Arrays',
    nickname: 'Brain-Inspired Edge Silicon',
    analogy:
      'Instead of ticking a loud metronome billions of times a second even when nothing happens, neurons stay silent until something moves.',
    howItWorks:
      'Neuromorphic chips colocate memory and spiking neuron circuits asynchronously, firing tiny electrical pulses only on sensor change—delivering robotics perception at milliwatt power budgets.',
    gameRule:
      'Unlocks the Neuromorphic Robotics Brain SKU class and lifts both campus R&D speed (+16%) and engineer mastery (+8).',
    didYouKnow:
      'The human brain runs continuous vision, speech, balance, and reasoning on roughly 20 watts—less electricity than a single modern desktop monitor.',
  },
  {
    id: 'exp1_event_vision',
    tab: 'silicon_supply',
    title: 'Event-Based Robotics Vision',
    nickname: 'Blink-Free Robot Eyes',
    analogy:
      'A regular camera films 60 blurry photos every second; an event camera only pings the exact pixels that just moved, in microseconds.',
    howItWorks:
      'Pairing neuromorphic spiking processors with event-based optical sensors lets drones and factory arms dodge obstacles and catch objects with sub-millisecond latency and minimal battery drain.',
    gameRule:
      'Shipping certified Neuromorphic SKUs shields you from robotics fleet recalls and opens surging autonomous edge contracts.',
    didYouKnow:
      'Event cameras suffer virtually zero motion blur even when tracking a spinning propeller blade or high-speed robotic welding arm.',
  },
  {
    id: 'exp1_autonomous_fab_bots',
    tab: 'buildings',
    title: 'Autonomous Cleanroom Robotics',
    nickname: 'Zero-Human Lights-Out Bays',
    analogy:
      'Humans shed millions of microscopic skin flakes every hour—replacing cleanroom foot traffic with gliding overhead robots keeps air pristine.',
    howItWorks:
      'Automated Material Handling Systems (AMHS) suspend rail-guided FOUP shuttles from cleanroom ceilings and pair them with mobile maintenance robots, running 24/7 "lights-out" fabs with zero human dust.',
    gameRule:
      'Researching Autonomous Cleanroom Robotics adds +14 Cleanroom score, trims particle defect density -12%, and cuts future build costs -12%.',
    didYouKnow:
      'A single modern megafab can run over 1,000 ceiling-mounted wafer transport vehicles traveling tens of thousands of kilometers per day without a single collision.',
  },
  {
    id: 'exp1_lunar_regolith',
    tab: 'silicon_supply',
    title: 'Lunar Regolith Silicon Refining',
    nickname: 'Moon-Dust Wafer Ingots',
    analogy:
      'Moon dust is already roughly one-fifth silicon bound to oxygen—roast it with solar mirrors and you harvest crystal-grade silicon plus breathable oxygen.',
    howItWorks:
      'Molten-regolith electrolysis splits lunar silicate soil into pure oxygen gas and metallurgical silicon, which vacuum zone-refining purifies toward solar and semiconductor wafer grades without Earth launch mass.',
    gameRule:
      'Lunar Regolith Refining cuts supply-shock penalties by 40%, boosts closed-loop UPW recycling +24%, and reduces geopolitical tension drift.',
    didYouKnow:
      'Silica (SiO₂) makes up over 40% of typical lunar highland and mare regolith by weight—making the Moon an abundant natural silicon quarry.',
  },
  {
    id: 'exp1_vacuum_deposition',
    tab: 'tech',
    title: 'Hard-Vacuum Space Deposition',
    nickname: 'Nature’s Ultimate Cleanroom',
    analogy:
      'On Earth you spend billions pumping air out of giant steel chambers; on the Moon you simply open a hatch into trillion-times-cleaner vacuum.',
    howItWorks:
      'Molecular Beam Epitaxy (MBE) and extreme-ultraviolet optics require ultra-high vacuum so gas molecules never scatter atoms or light—a condition available naturally across the lunar surface.',
    gameRule:
      'Unlocks the Cislunar Vacuum Compute Tile hardware class and slashes effective defect density by -18% across advanced nodes.',
    didYouKnow:
      'Ultra-high vacuum wakes trailing behind orbiting spacecraft can be orders of magnitude emptier than the best terrestrial laboratory vacuum chambers.',
  },
  {
    id: 'exp1_solar_flare_shielding',
    tab: 'events',
    title: 'Solar-Flare Magnetic & Regolith Shielding',
    nickname: 'Storm Shelters for Space Fabs',
    analogy:
      'Burying your moon cleanroom beneath two meters of packed lunar soil works like a stone storm cellar against sun-blast radiation.',
    howItWorks:
      'Coronal mass ejections flood cislunar space with energetic protons that flip memory bits and degrade lithography resists; sintered regolith domes and active superconducting shields absorb lethal particle fluxes.',
    gameRule:
      'Hold a $30M reserve on Lunar Helium Ridge so you can activate magnetic storm vaults cleanly during X-Class Solar Flare events.',
    didYouKnow:
      'A few meters of compacted lunar regolith blocks both extreme +120 °C / -170 °C surface temperature swings and hazardous solar proton storms.',
  },
  {
    id: 'exp1_cislunar_treaty',
    tab: 'events',
    title: 'Cislunar Resource & Orbital Trade Law',
    nickname: 'Rules of the High Frontier',
    analogy:
      'Just like maritime law governs international sea lanes and deep-ocean cables, cislunar compacts decide who shares prime lunar solar peaks.',
    howItWorks:
      'Because only a handful of lunar polar "peaks of eternal light" receive near-continuous sunlight and sit near shadowed ice craters, diplomatic treaties govern safety zones, spectrum coordination, and mineral extraction.',
    gameRule:
      'Balancing open scientific relay pledges against private foundry claims in Act V determines whether orbital tension stays calm or sparks sanctions.',
    didYouKnow:
      'Lunar polar rims near Shackleton Crater receive sunlight over 80–90% of the year while neighboring crater floors stay permanently frozen at 40 Kelvin.',
  },
  {
    id: 'exp1_zero_g_wafer_handling',
    tab: 'buildings',
    title: 'Low-Gravity Wafer Transport',
    nickname: 'Feather-Light Silicon Handling',
    analogy:
      'In one-sixth Earth gravity, huge 450mm wafers barely sag under their own weight—preventing microscopic warp during nanometer printing.',
    howItWorks:
      'On Earth, gravitational bow limits how large silicon wafers can grow before robots bend them; lunar 0.16g gravity dramatically cuts mechanical wafer sag and thermal convection turbulence.',
    gameRule:
      'Foundries operating on Lunar Helium Ridge enjoy a permanent -22% baseline defect advantage once closed-loop UPW reclamation is established.',
    didYouKnow:
      'Earth fabs standardized on 300mm (12-inch) wafers decades ago partly because heavier 450mm silicon discs demanded massive re-engineering of robotic handling and vibration isolation.',
  },
  {
    id: 'exp1_alpine_quantum',
    tab: 'regions',
    title: 'Alpine Quantum Valley',
    nickname: 'Glacial Cryo-Physics Enclave',
    analogy:
      'A high-altitude Swiss-style precision research valley where ice-cold mountain water chills quantum fridges and top physicists bike to the cleanroom.',
    howItWorks:
      'Combining glacial hydroelectricity, cold ambient thermal sinks, low seismic drift, and dense photonics/quantum university clusters makes Alpine valleys premier hubs for sub-1nm R&D despite steep tunneling costs.',
    gameRule:
      'Alpine Quantum Valley grants +28% cooling, +16% R&D speed, -10% defects, and calm +0.55/qtr tension—balanced by +14% build cost and +6% upkeep.',
    didYouKnow:
      'High-altitude alpine research institutes pioneered some of the earliest low-temperature superconductivity and precision optical metrology instruments in history.',
  },
  {
    id: 'exp1_lunar_ridge',
    tab: 'regions',
    title: 'Lunar Helium Ridge',
    nickname: 'The Cislunar Vacuum Frontier',
    analogy:
      'A sunlit mountaintop above a shadowed crater of water ice—endless solar panels, perfect vacuum, and zero airborne dust, if you guard every drop of water.',
    howItWorks:
      'Perpetual ridge illumination powers continuous vacuum deposition and zone refining, while nearby polar cold traps supply scarce ice that must be purified and recycled through ultra-tight closed loops.',
    gameRule:
      'Lunar Helium Ridge slashes baseline defects by -22% with +24% solar power and +15% R&D, offset by -26% UPW yield and +16% build costs.',
    didYouKnow:
      'Because the Moon has virtually no atmosphere, mirrors and solar concentrators never weather from wind, rain, or dust storms—though electrostatic lunar dust clings tightly to equipment.',
  },
  {
    id: 'exp1_multi_era_econ',
    tab: 'regions',
    title: 'Post-Moore Multi-Era Silicon Economics',
    nickname: 'Beyond Simple Shrinking',
    analogy:
      'When making bricks smaller stops being enough, master builders invent laser bridges, freezing super-rooms, brain-like bricks, and factories in space.',
    howItWorks:
      'Modern semiconductor progress no longer relies solely on shrinking planar transistors—value now compounds across 3D chiplets, co-packaged photonics, neuromorphic specialization, cryo-quantum accelerators, and off-world vacuum manufacturing.',
    gameRule:
      'Toggle Expansion Packs in Setup → Expansions & Mods to play Core 28nm–1.4nm campaigns or unlock the full Frontier Horizons era through 0.7nm Cryo-Quantum.',
    didYouKnow:
      'Economists describe the post-Moore era as "More than Moore": pairing heterogeneous optical, analog, quantum, and neuromorphic dies inside a single package rather than forcing one process to do everything.',
  },
];

export const FABIPEDIA_BY_ID: Record<string, FabipediaEntry> = Object.fromEntries(
  FABIPEDIA_ENTRIES.map((e) => [e.id, e]),
);
