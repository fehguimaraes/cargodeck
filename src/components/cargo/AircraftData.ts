// Aircraft-specific cargo configurations
// All weights in KG, convert as needed

export const AIRCRAFT_CONFIGS = {
  "B77F": {
    name: "Boeing 777F",
    maxPayload: 102000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R", "8L", "8R", "9L", "9R", "10L", "10R"],
        maxWeight: 68000,
        uldTypes: ["PMC", "PAG", "PLA", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "14L", "14R", "21L", "21R", "22L", "22R", "23L", "23R", "24L", "24R"],
        maxWeight: 15000,
        uldTypes: ["LD3", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "34L", "34R", "41L", "41R", "42L", "42R", "43L", "43R", "44L", "44R"],
        maxWeight: 14000,
        uldTypes: ["LD3", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 5000,
        uldTypes: ["BULK"],
        maxUldWeight: 5000
      }
    },
    cgRange: { forward: 14, aft: 44 },
    cgTarget: 28
  },
  "B748": {
    name: "Boeing 747-8F",
    maxPayload: 134000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R", "8L", "8R", "9L", "9R", "10L", "10R", "11L", "11R", "12L", "12R"],
        maxWeight: 90000,
        uldTypes: ["PMC", "PAG", "PLA", "PGA", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "14L", "14R", "15L", "15R", "21L", "21R", "22L", "22R", "23L", "23R", "24L", "24R", "25L", "25R"],
        maxWeight: 20000,
        uldTypes: ["LD3", "LD1", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "34L", "34R", "35L", "35R", "41L", "41R", "42L", "42R", "43L", "43R", "44L", "44R", "45L", "45R"],
        maxWeight: 18000,
        uldTypes: ["LD3", "LD1", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 6000,
        uldTypes: ["BULK"],
        maxUldWeight: 6000
      }
    },
    cgRange: { forward: 12, aft: 40 },
    cgTarget: 26
  },
  "B744": {
    name: "Boeing 747-400F",
    maxPayload: 124000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R", "8L", "8R", "9L", "9R", "10L", "10R", "11L", "11R"],
        maxWeight: 85000,
        uldTypes: ["PMC", "PAG", "PLA", "PGA", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "14L", "14R", "21L", "21R", "22L", "22R", "23L", "23R", "24L", "24R"],
        maxWeight: 18000,
        uldTypes: ["LD3", "LD1", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "34L", "34R", "41L", "41R", "42L", "42R", "43L", "43R", "44L", "44R"],
        maxWeight: 16000,
        uldTypes: ["LD3", "LD1", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 5000,
        uldTypes: ["BULK"],
        maxUldWeight: 5000
      }
    },
    cgRange: { forward: 13, aft: 41 },
    cgTarget: 27
  },
  "B742": {
    name: "Boeing 747-200F",
    maxPayload: 110000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R", "8L", "8R", "9L", "9R", "10L", "10R"],
        maxWeight: 75000,
        uldTypes: ["PMC", "PAG", "PLA", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "14L", "14R", "21L", "21R", "22L", "22R", "23L", "23R", "24L", "24R"],
        maxWeight: 16000,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "34L", "34R", "41L", "41R", "42L", "42R", "43L", "43R", "44L", "44R"],
        maxWeight: 14000,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 5000,
        uldTypes: ["BULK"],
        maxUldWeight: 5000
      }
    },
    cgRange: { forward: 14, aft: 42 },
    cgTarget: 28
  },
  "A333": {
    name: "Airbus A330-300F",
    maxPayload: 70000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R", "8L", "8R"],
        maxWeight: 48000,
        uldTypes: ["PMC", "PAG", "AMJ", "DQF"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "21L", "21R", "22L", "22R", "23L", "23R"],
        maxWeight: 12000,
        uldTypes: ["LD3", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "41L", "41R", "42L", "42R", "43L", "43R"],
        maxWeight: 8000,
        uldTypes: ["LD3", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 2000,
        uldTypes: ["BULK"],
        maxUldWeight: 2000
      }
    },
    cgRange: { forward: 17, aft: 40 },
    cgTarget: 28
  },
  "MD11": {
    name: "McDonnell Douglas MD-11F",
    maxPayload: 91000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R", "8L", "8R", "9L", "9R"],
        maxWeight: 65000,
        uldTypes: ["PMC", "PAG", "PLA", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "21L", "21R", "22L", "22R", "23L", "23R"],
        maxWeight: 12000,
        uldTypes: ["LD3", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "41L", "41R", "42L", "42R", "43L", "43R"],
        maxWeight: 10000,
        uldTypes: ["LD3", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 4000,
        uldTypes: ["BULK"],
        maxUldWeight: 4000
      }
    },
    cgRange: { forward: 15, aft: 38 },
    cgTarget: 26
  },
  "B763": {
    name: "Boeing 767-300F",
    maxPayload: 54000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R"],
        maxWeight: 38000,
        uldTypes: ["PMC", "PAG", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "21L", "21R", "22L", "22R"],
        maxWeight: 8000,
        uldTypes: ["LD3", "LD2", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "41L", "41R", "42L", "42R"],
        maxWeight: 6000,
        uldTypes: ["LD3", "LD2", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 2000,
        uldTypes: ["BULK"],
        maxUldWeight: 2000
      }
    },
    cgRange: { forward: 16, aft: 42 },
    cgTarget: 29
  },
  "B752": {
    name: "Boeing 757-200F",
    maxPayload: 39000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R"],
        maxWeight: 28000,
        uldTypes: ["PMC", "PAG"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "21L", "21R"],
        maxWeight: 5500,
        uldTypes: ["LD3", "LD2", "AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "41L", "41R"],
        maxWeight: 4000,
        uldTypes: ["LD3", "LD2", "AKE"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 1500,
        uldTypes: ["BULK"],
        maxUldWeight: 1500
      }
    },
    cgRange: { forward: 17, aft: 40 },
    cgTarget: 28
  },
  "B722": {
    name: "Boeing 727-200F",
    maxPayload: 27000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R"],
        maxWeight: 20000,
        uldTypes: ["PMC", "PAG"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "21L", "21R", "22L", "22R"],
        maxWeight: 3500,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "41L", "41R"],
        maxWeight: 2500,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 1000,
        uldTypes: ["BULK"],
        maxUldWeight: 1000
      }
    },
    cgRange: { forward: 18, aft: 38 },
    cgTarget: 28
  },
  "A306": {
    name: "Airbus A300-600F",
    maxPayload: 51000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R"],
        maxWeight: 35000,
        uldTypes: ["PMC", "PAG", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "21L", "21R", "22L", "22R", "23L", "23R"],
        maxWeight: 8000,
        uldTypes: ["LD3", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "41L", "41R", "42L", "42R", "43L", "43R"],
        maxWeight: 6000,
        uldTypes: ["LD3", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 2000,
        uldTypes: ["BULK"],
        maxUldWeight: 2000
      }
    },
    cgRange: { forward: 16, aft: 40 },
    cgTarget: 28
  },
  "A332": {
    name: "Airbus A330-200F",
    maxPayload: 65000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R", "6L", "6R", "7L", "7R"],
        maxWeight: 45000,
        uldTypes: ["PMC", "PAG", "AMJ", "DQF"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R", "21L", "21R", "22L", "22R", "23L", "23R"],
        maxWeight: 10000,
        uldTypes: ["LD3", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R", "33L", "33R", "41L", "41R", "42L", "42R", "43L", "43R"],
        maxWeight: 8000,
        uldTypes: ["LD3", "AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 2000,
        uldTypes: ["BULK"],
        maxUldWeight: 2000
      }
    },
    cgRange: { forward: 17, aft: 40 },
    cgTarget: 28
  },
  "E190": {
    name: "Embraer E190F",
    maxPayload: 13500,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R"],
        maxWeight: 10000,
        uldTypes: ["LD3", "AKE", "DQF"],
        maxUldWeight: 1588
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R"],
        maxWeight: 1800,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R"],
        maxWeight: 1200,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 500,
        uldTypes: ["BULK"],
        maxUldWeight: 500
      }
    },
    cgRange: { forward: 20, aft: 38 },
    cgTarget: 29
  },
  "E195": {
    name: "Embraer E195LRF",
    maxPayload: 15000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R"],
        maxWeight: 11000,
        uldTypes: ["LD3", "AKE", "DQF"],
        maxUldWeight: 1588
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11L", "11R", "12L", "12R", "13L", "13R"],
        maxWeight: 2000,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31L", "31R", "32L", "32R"],
        maxWeight: 1500,
        uldTypes: ["LD3", "AKE"],
        maxUldWeight: 1588
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 500,
        uldTypes: ["BULK"],
        maxUldWeight: 500
      }
    },
    cgRange: { forward: 19, aft: 39 },
    cgTarget: 29
  }
};

// `active` marks the refrigerated units (a RAP on the main deck, an RKN in a hold). They are never
// picked at random: a shipment that needs them (frozen goods) gets them. Their tare, gross limit and
// volume are rough figures for review, not a manufacturer's.
// `volume` is the usable cargo volume in m3 (what fits inside the contour, not the bounding box).
// These are round numbers meant for review, not manufacturer figures. A bulk position has no
// fixed size: the generator scales it to the hold's weight limit (see uldVolume).
export const ULD_TYPES = {
  PMC: { name: "PMC Pallet", tare: 110, maxGross: 6800, volume: 16.0, dimensions: "318x244x244 cm" },
  PAG: { name: "PAG Pallet", tare: 95, maxGross: 6800, volume: 15.0, dimensions: "318x224x244 cm" },
  PLA: { name: "PLA Pallet", tare: 120, maxGross: 6800, volume: 18.0, dimensions: "318x244x305 cm" },
  PGA: { name: "PGA Pallet", tare: 140, maxGross: 6800, volume: 32.0, dimensions: "606x244x244 cm" },
  AMJ: { name: "AMJ Container", tare: 150, maxGross: 6033, volume: 17.0, dimensions: "318x244x244 cm" },
  DQF: { name: "DQF Container", tare: 85, maxGross: 1588, volume: 3.9, dimensions: "153x156x163 cm" },
  LD3: { name: "LD3 Container", tare: 70, maxGross: 1588, volume: 4.3, dimensions: "153x156x163 cm" },
  LD7: { name: "LD7 Container", tare: 100, maxGross: 3175, volume: 7.0, dimensions: "318x156x163 cm" },
  LD1: { name: "LD1 Container", tare: 70, maxGross: 1588, volume: 4.9, dimensions: "228x156x163 cm" },
  LD2: { name: "LD2 Container", tare: 55, maxGross: 1225, volume: 3.4, dimensions: "119x156x163 cm" },
  AKE: { name: "AKE Container (LD3 equiv)", tare: 75, maxGross: 1588, volume: 4.3, dimensions: "153x156x163 cm" },
  AKH: { name: "AKH Container (LD3 half)", tare: 55, maxGross: 1134, volume: 3.0, dimensions: "153x156x114 cm" },
  AAA: { name: "AAA Container (LD1 equiv)", tare: 75, maxGross: 1588, volume: 4.9, dimensions: "228x156x163 cm" },
  RAP: { name: "RAP Active Reefer Pallet", tare: 650, maxGross: 4500, volume: 5.0, active: true, dimensions: "318x244 cm base, insulated" },
  RKN: { name: "RKN Active Reefer Container", tare: 330, maxGross: 1500, volume: 2.8, active: true, dimensions: "153x156x163 cm, insulated" },
  BULK: { name: "Bulk/Loose", tare: 0, maxGross: 99999, volume: 12.0, dimensions: "Variable" }
};

for (const config of Object.values<any>(AIRCRAFT_CONFIGS)) {
  for (const [key, section] of Object.entries<any>(config.sections)) {
    if (key === 'mainDeck') section.uldTypes.push('RAP');
    else if (key !== 'bulk') section.uldTypes.push('RKN');
  }
}

export const getAircraftConfig = (icaoCode) => {
  return AIRCRAFT_CONFIGS[icaoCode] || AIRCRAFT_CONFIGS["B77F"];
};

export const convertWeight = (weight, fromUnit, toUnit) => {
  if (fromUnit === toUnit) return weight;
  if (fromUnit === "KG" && toUnit === "LBS") return weight * 2.20462;
  if (fromUnit === "LBS" && toUnit === "KG") return weight / 2.20462;
  return weight;
};

export const formatWeight = (weight, unit) => {
  return `${Math.round(weight).toLocaleString()} ${unit}`;
};

/** Usable volume in m3 of one position. A bulk position is sized from its section's weight limit. */
export const uldVolume = (uldType: string, section?: { maxWeight?: number }): number => {
  if (uldType === 'BULK') {
    const sized = (section?.maxWeight ?? 4000) * 0.003;
    return Math.round(Math.min(18, Math.max(4, sized)) * 10) / 10;
  }
  return ULD_TYPES[uldType]?.volume ?? 4.3;
};
