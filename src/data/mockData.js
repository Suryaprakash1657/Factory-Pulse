// Mock data for FactoryPulse IoT-based Quality and Predictive Maintenance dashboard

export const INITIAL_MACHINES = [
  {
    id: "CNC-01",
    name: "CNC Spindle Miller",
    type: "Milling Machine",
    model: "VMC-850-II",
    installationDate: "2023-03-12",
    temperature: 78.4,      // Celsius
    toolWear: 64.2,         // Percent
    vibration: 2.4,         // mm/s
    lastMaintenance: "2026-05-18",
    healthScore: 72,        // 0-100
    status: "Warning",      // Healthy, Warning, Critical
    location: "Bay 1 - Machining Wing",
    manufacturer: "Precision Corp",
    maintenanceHistory: [
      {
        id: "m-101",
        date: "2026-05-18",
        type: "Calibration",
        technician: "Alex Rivera",
        partsReplaced: "None (Lubricated spindle)",
        remarks: "Scheduled spindle lubrication and speed calibration. Tool wear is increasing steadily, monitor spindle bearings."
      },
      {
        id: "m-102",
        date: "2026-02-14",
        type: "Scheduled",
        technician: "Sarah Jenkins",
        partsReplaced: "Cooling Fan, Filter",
        remarks: "Replaced faulty intake fan. Temperature stabilized after service."
      }
    ],
    defectHistory: [
      {
        id: "d-201",
        productId: "PRD-CNC-882",
        type: "Surface Roughness",
        severity: "Minor",
        quantity: 2,
        inspector: "Dave Vance",
        date: "2026-07-10",
        notes: "Minor tool marks on the outer flange. Adjust feed rate."
      }
    ]
  },
  {
    id: "ROB-02",
    name: "6-Axis Assembly Arm",
    type: "Robot Arm",
    model: "FANUC M-20iD",
    installationDate: "2024-01-05",
    temperature: 42.1,
    toolWear: 18.5,
    vibration: 0.8,
    lastMaintenance: "2026-06-22",
    healthScore: 94,
    status: "Healthy",
    location: "Bay 2 - Final Assembly",
    manufacturer: "Fanuc Robotics",
    maintenanceHistory: [
      {
        id: "m-103",
        date: "2026-06-22",
        type: "Scheduled",
        technician: "Dave Vance",
        partsReplaced: "Joint 3 Gear Harness",
        remarks: "Preventative replacement of wiring harness on joints. Joint movement is within spec."
      }
    ],
    defectHistory: []
  },
  {
    id: "IMM-03",
    name: "Hydraulic Injection Molder",
    type: "Injection Molder",
    model: "ENGEL Duo 500",
    installationDate: "2022-08-20",
    temperature: 112.8,    // Very high!
    toolWear: 82.1,         // Critical wear!
    vibration: 5.8,         // Severe vibrations!
    lastMaintenance: "2026-04-10",
    healthScore: 38,
    status: "Critical",
    location: "Bay 3 - Molding Section",
    manufacturer: "Engel Holding",
    maintenanceHistory: [
      {
        id: "m-104",
        date: "2026-04-10",
        type: "Breakdown",
        technician: "Mark Zhang",
        partsReplaced: "Hydraulic Seal, Pressure Valve",
        remarks: "Emergency service due to hydraulic line pressure drop. Replaced seal and calibrated pressure."
      },
      {
        id: "m-105",
        date: "2025-10-15",
        type: "Scheduled",
        technician: "Alex Rivera",
        partsReplaced: "Heating Elements",
        remarks: "Replaced band heaters in chamber 2 and 3."
      }
    ],
    defectHistory: [
      {
        id: "d-202",
        productId: "PRD-PLA-009",
        type: "Dimensional Warping",
        severity: "Critical",
        quantity: 12,
        inspector: "Lisa Cooper",
        date: "2026-07-10",
        notes: "Major warping due to cooling rate mismatch. Corresponds with chamber overheating."
      },
      {
        id: "d-203",
        productId: "PRD-PLA-015",
        type: "Flash Defect",
        severity: "Major",
        quantity: 8,
        inspector: "Lisa Cooper",
        date: "2026-07-09",
        notes: "Excess plastic leaking past molds. Indicates pressure valve seal wearing off."
      }
    ]
  },
  {
    id: "CONV-04",
    name: "Sortation Conveyor System",
    type: "Conveyor Belt",
    model: "Intralox S400",
    installationDate: "2021-11-15",
    temperature: 35.6,
    toolWear: 22.4,
    vibration: 1.2,
    lastMaintenance: "2026-06-01",
    healthScore: 89,
    status: "Healthy",
    location: "Warehouse - Sorting Dock",
    manufacturer: "Intralox LLC",
    maintenanceHistory: [
      {
        id: "m-106",
        date: "2026-06-01",
        type: "Scheduled",
        technician: "Sarah Jenkins",
        partsReplaced: "Drive Belt, Roller Bearings",
        remarks: "Regular belt replacement. Lubed all idle rollers."
      }
    ],
    defectHistory: []
  },
  {
    id: "AGV-05",
    name: "Material Transport AGV",
    type: "AGV (Robot)",
    model: "OTTO 1500",
    installationDate: "2025-05-10",
    temperature: 55.2,
    toolWear: 51.0,         // Battery health/wheel wear
    vibration: 3.1,         // rough running
    lastMaintenance: "2026-05-02",
    healthScore: 78,
    status: "Warning",
    location: "All Zones - Transport",
    manufacturer: "OTTO Motors",
    maintenanceHistory: [
      {
        id: "m-107",
        date: "2026-05-02",
        type: "Scheduled",
        technician: "Mark Zhang",
        partsReplaced: "Caster Wheels",
        remarks: "Replaced worn polyurethane tires. Battery health at 81% capacity."
      }
    ],
    defectHistory: []
  },
  {
    id: "HYD-06",
    name: "Heavy Hydraulic Stamping Press",
    type: "Stamping Press",
    model: "Schuler Press-400",
    installationDate: "2020-02-18",
    temperature: 49.3,
    toolWear: 34.6,
    vibration: 1.9,
    lastMaintenance: "2026-03-30",
    healthScore: 85,
    status: "Healthy",
    location: "Bay 4 - Heavy Metal Stamping",
    manufacturer: "Schuler AG",
    maintenanceHistory: [
      {
        id: "m-108",
        date: "2026-03-30",
        type: "Scheduled",
        technician: "Alex Rivera",
        partsReplaced: "O-Ring Seal Kit",
        remarks: "Annual press overhaul. Repacked main cylinder seals. System holding pressure within 0.5% tolerance."
      }
    ],
    defectHistory: [
      {
        id: "d-204",
        productId: "PRD-MET-991",
        type: "Surface Microcrack",
        severity: "Major",
        quantity: 3,
        inspector: "Dave Vance",
        date: "2026-07-08",
        notes: "Hairline cracks detected on corner folds. Suggest slowing press stroke rate."
      }
    ]
  },
  {
    id: "LSR-07",
    name: "Fiber Laser Cutter",
    type: "Laser Cutter",
    model: "Trumpf TruLaser 5030",
    installationDate: "2023-09-08",
    temperature: 38.4,
    toolWear: 12.8,         // Laser diode age
    vibration: 0.4,
    lastMaintenance: "2026-05-10",
    healthScore: 97,
    status: "Healthy",
    location: "Bay 1 - Machining Wing",
    manufacturer: "Trumpf Group",
    maintenanceHistory: [
      {
        id: "m-109",
        date: "2026-05-10",
        type: "Calibration",
        technician: "Sarah Jenkins",
        partsReplaced: "Laser Optics Protective Glass",
        remarks: "Cleaned resonator mirrors, swapped out protective glass. Beam alignment calibration complete."
      }
    ],
    defectHistory: []
  },
  {
    id: "PKG-08",
    name: "High Speed Packaging Sealer",
    type: "Packaging Machine",
    model: "Bosch Pack-301",
    installationDate: "2024-06-15",
    temperature: 165.5,    // High heater temperature is normal but has narrow tolerance
    toolWear: 29.2,
    vibration: 1.1,
    lastMaintenance: "2026-06-15",
    healthScore: 92,
    status: "Healthy",
    location: "Bay 5 - Packaging & Shipping",
    manufacturer: "Bosch Packaging",
    maintenanceHistory: [
      {
        id: "m-110",
        date: "2026-06-15",
        type: "Scheduled",
        technician: "Mark Zhang",
        partsReplaced: "Heating Element Block, Cutting Knife",
        remarks: "Annual refurbishment. Replaced heat sealing jaws and rotary cutting knife. Sealed alignment verified."
      }
    ],
    defectHistory: []
  }
];

export const INITIAL_ALERTS = [
  {
    id: "alert-1",
    severity: "Critical", // Critical, Warning
    machineId: "IMM-03",
    timestamp: "2026-07-10 21:45:12",
    title: "Chamber Overheating (112.8°C)",
    suggestedAction: "Shutdown injection heater immediately and verify hydraulic cooler line flow.",
    acknowledged: false
  },
  {
    id: "alert-2",
    severity: "Critical",
    machineId: "IMM-03",
    timestamp: "2026-07-10 21:50:00",
    title: "Excessive Vibration Detected (5.8 mm/s)",
    suggestedAction: "Inspect hydraulic cylinder clamping bolts. Check for pressure spikes.",
    acknowledged: false
  },
  {
    id: "alert-3",
    severity: "Warning",
    machineId: "CNC-01",
    timestamp: "2026-07-10 20:30:15",
    title: "High Spindle Temperature (78.4°C)",
    suggestedAction: "Check coolant flow rates and verify tool loading settings.",
    acknowledged: false
  },
  {
    id: "alert-4",
    severity: "Warning",
    machineId: "AGV-05",
    timestamp: "2026-07-10 19:15:40",
    title: "AGV Excessive Caster Vibration (3.1 mm/s)",
    suggestedAction: "Schedule drive wheel inspection. Clear debris from floor guidance track.",
    acknowledged: false
  }
];

export const SYSTEM_SETTINGS = {
  tempThreshold: 85.0,        // Above this causes Warning (or Critical for normal low temp machines)
  toolWearThreshold: 75.0,    // Above this is Critical
  vibrationThreshold: 4.0,    // Above this is Critical
  technicians: ["Alex Rivera", "Sarah Jenkins", "Mark Zhang", "Dave Vance", "Emma Watson"],
  defectTypes: ["Surface Roughness", "Dimensional Warping", "Flash Defect", "Surface Microcrack", "Sealing Tear", "Other"],
  serviceTypes: ["Scheduled", "Calibration", "Breakdown", "Audit"],
  severities: ["Minor", "Major", "Critical"]
};
