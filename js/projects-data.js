/**
 * GABRIEL'S GAME CONCEPT VAULT (projects-data.js)
 * ------------------------------------------------
 * Want to add a new game concept to your website?
 * Just add a new object to window.GABRIEL_PROJECTS below (or use the
 * "New Concept Builder" form right on your webpage to generate it!).
 */
window.GABRIEL_PROJECTS = [
  {
    id: "city-rush",
    codename: "CONCEPT 01 // UE5 OPEN-WORLD ACTION",
    title: "City Rush: Getaway Racer",
    category: "open-world",
    status: "GITHUB REPO LIVE",
    image: "./assets/city-rush.jpg",
    fallbackImage: "./assets/city-rush.svg",
    repoUrl: "https://github.com/daoudgabriel3-maker/CityGame",
    labMode: "chase",
    summary:
      "An open-world urban street racing & police getaway sandbox built in Unreal Engine 5 City Sample with custom C++ and Python systems — featuring AI interceptor squads, helicopter searchlights, nitrous purge physics, dynamic storm weather, and a custom track builder.",
    tags: ["Unreal Engine 5", "C++", "Python", "AI Pursuit Roles", "HLSL Shaders", "Chaos Vehicles"],
    coreSystems: [
      "Coordinated AI Police heat escalation: patrol cruisers, SWAT vans, and Air-One helicopter spotlight tracking",
      "Free Roam delivery contracts, Paint & Spray stealth resets, Repair Shops, and in-world Custom Track Builder",
      "Procedural multi-profile engine audio synthesizer (V8 Muscle, Turbo-4, V12, Electric) & HLSL livery underglow shaders",
      "Dynamic weather transitions (clear night, rain streaks, lightning bolts) + Photo Mode time dilation"
    ],
    nextMilestones: [
      "Coordinated AI Box-In roles (Lead Interceptor, Left/Right Flankers) & roadblock spike strips at Heat 4+",
      "Escape cooldown evade bar with 2x Clean Getaway multiplier",
      "Shareable custom circuit track codes & full AI street racer grids"
    ]
  },
  {
    id: "f1-telemetry",
    codename: "CONCEPT 02 // AI MOTORSPORT SIMULATION",
    title: "Apex Telemetry: F1 Racing Core",
    category: "ai-sim",
    status: "UE5 C++ PLUGIN",
    image: "./assets/f1-telemetry.jpg",
    fallbackImage: "./assets/f1-telemetry.svg",
    repoUrl: "https://github.com/daoudgabriel3-maker",
    labMode: "f1",
    summary:
      "A drop-in Unreal Engine 5 C++ Formula racing plugin featuring a real-time dynamic AI racing line that computes optimal corner speeds from track curvature, aero downforce, drag, and tire grip — shifting braking zones live based on your exact speed.",
    tags: ["UE5 Plugin", "C++", "AI Racing Line", "Aero Physics", "DRS & Telemetry"],
    coreSystems: [
      "Dynamic 3-color on-track racing spline (Green = Full Throttle, Amber = Lift, Red = Instant Braking Point)",
      "High-downforce Formula physics: 13,000 RPM powerband, 8-speed sequential gearbox, speed-sensitive aero grip, and DRS",
      "Adaptive AI Drivers (0–100 skill) with corner braking, overtaking offsets, collision avoidance, and recovery",
      "Grand Prix RaceManager with staggered grid, 5-red-lights random launch sequence, and full telemetry HUD tower"
    ],
    nextMilestones: [
      "Purple/Green sector delta splits & live track mini-map",
      "Tire compound degradation, pit-stop strategy, and fuel load physics",
      "Replicated online multiplayer race lobbies"
    ]
  },
  {
    id: "mover-sandbox",
    codename: "CONCEPT 03 // NEXT-GEN PHYSICS & OPTICS",
    title: "Tactical Lens: Mover 5.8 Physics Lab",
    category: "physics",
    status: "PHYSICS PROTOTYPE",
    image: "./assets/mover-sandbox.svg",
    fallbackImage: "./assets/mover-sandbox.svg",
    repoUrl: "https://github.com/daoudgabriel3-maker",
    labMode: "physics",
    summary:
      "Exploring Unreal Engine's next-generation Mover 5.8 locomotion, GASP/ALS animation blending, articulated ragdoll physics transitions, and ultra-wide bodycam camera stabilization inside destructible city environments.",
    tags: ["UE Mover 5.8", "GASP / ALS", "Ragdoll Physics", "Bodycam Optics", "C++ Subsystems"],
    coreSystems: [
      "Seamless animation-to-physics ragdoll blending and reactive impulse recovery using UE Mover 5.8",
      "Ultra-wide fisheye camera lens visualization with gyro tilt, dynamic exposure, and micro-shake feedback",
      "Modular urban destruction & high-velocity impact particle showers in City Sample",
      "Custom C++ subsystem architecture for clean gameplay testing and slow-motion frame inspection"
    ],
    nextMilestones: [
      "Interactive obstacle traversal & procedural hand-placement",
      "Real-time velocity & force-vector debug visualizer HUD toggle",
      "Destructible glass and multi-stage structural fracture arenas"
    ]
  },
  {
    id: "rob-run",
    codename: "CONCEPT 04 // HIGH-SPEED URBAN TRAVERSAL",
    title: "Rob Run: Neon Rooftop Sprint",
    category: "parkour",
    status: "CONCEPT LAB",
    image: "./assets/rob-run.jpg",
    fallbackImage: "./assets/rob-run.svg",
    repoUrl: "https://github.com/daoudgabriel3-maker",
    labMode: "chase",
    summary:
      "A high-adrenaline urban parkour & rooftop dash game concept combining momentum-based wall-runs, glowing sky-rail zip lines, reactive city crowds, and split-second route choices across a towering neon skyline.",
    tags: ["Game Concept", "Parkour Flow", "Procedural Routes", "Neon Skyline", "Time Trial"],
    coreSystems: [
      "Momentum-chaining traversal loop: slide-boosts, rooftop vaulting, and holographic zip-rail transfers",
      "AI-director route events that shift shortcuts, helicopter drones, and moving skyline platforms mid-run",
      "Ghost-runner hologram races and millisecond checkpoint split deltas",
      "Stylized high-contrast neon readability cues guiding players at full sprint speed"
    ],
    nextMilestones: [
      "Playable greybox rooftop time-trial course in Unreal Engine 5",
      "Grapple-hook swing arc physics prototype",
      "Procedural endless skyline challenge mode"
    ]
  }
];
