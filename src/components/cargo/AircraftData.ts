// Aircraft-specific cargo configurations
import { PMDG_777F_CG, PMDG_777F_ENVELOPE, PMDG_777F_FUEL } from './CenterOfGravity';
// All weights in KG, convert as needed
//
// SCOPE: CargoDeck is built around the Boeing 777F. Only aircraft with `listed: true` show up in
// the app (the manual entry list, and what an OFP is accepted as); the others are kept in the code
// but hidden, so that nothing in the code assumes a single aircraft and they can come back later.
//
// WHERE THE DATA COMES FROM (none of it is from a weight-and-balance manual):
//  - 777F: the position layout (27 main deck positions, lower hold rows 11/12/13/21/22/23 and
//    31/32/41/42) follows a layout reference found by the author. Section weight limits, ULD
//    volumes, tares and gross limits are rounded figures, and CG is a simplified model.
//  - every other aircraft: positions, limits and sections are approximations from the original
//    project and have not been checked against anything. Their main decks still use the old
//    numbered rows (1L, 1R, ...), which are known not to match the real aircraft.

export const AIRCRAFT_CONFIGS = {
  "B77F": {
    name: "Boeing 777F",
    listed: true,
    maxPayload: 102000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["AL", "AR", "BL", "BR", "CL", "CR", "DL", "DR", "EL", "ER", "FL", "FR", "GL", "GR", "HL", "HR", "JL", "JR", "KL", "KR", "LL", "LR", "ML", "MR", "PL", "PR", "R"],
        maxWeight: 62655,
        uldTypes: ["PMC", "PAG", "PLA", "AMJ"],
        maxUldWeight: 6800
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R"],
        rowLayout: true,
        maxWeight: 20707,
        uldTypes: ["P1P", "AKE", "AKH", "AAA"],
        maxUldWeight: 3175
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "41P", "41L", "41R", "42P", "42L", "42R"],
        rowLayout: true,
        maxWeight: 17278,
        uldTypes: ["P1P", "AKE", "AKH", "AAA"],
        maxUldWeight: 3175
      },
      bulk: {
        name: "Bulk Cargo",
        positions: ["BULK"],
        maxWeight: 2924,
        uldTypes: ["BULK"],
        maxUldWeight: 2924
      }
    },
    cgRange: { forward: 14, aft: 44 },
    cgTarget: 28
  },
  "B748": {
    name: "Boeing 747-8F",
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "14P", "14L", "14R", "15P", "15L", "15R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R", "24P", "24L", "24R", "25P", "25L", "25R"],
        rowLayout: true,
        maxWeight: 20000,
        uldTypes: ["P1P", "AKC", "AKE", "AKH", "AAA"],
        maxUldWeight: 3175
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "34P", "34L", "34R", "35P", "35L", "35R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R", "44P", "44L", "44R", "45P", "45L", "45R"],
        rowLayout: true,
        maxWeight: 18000,
        uldTypes: ["P1P", "AKC", "AKE", "AKH", "AAA"],
        maxUldWeight: 3175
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "14P", "14L", "14R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R", "24P", "24L", "24R"],
        rowLayout: true,
        maxWeight: 18000,
        uldTypes: ["P1P", "AKC", "AKE", "AKH"],
        maxUldWeight: 3175
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "34P", "34L", "34R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R", "44P", "44L", "44R"],
        rowLayout: true,
        maxWeight: 16000,
        uldTypes: ["P1P", "AKC", "AKE", "AKH"],
        maxUldWeight: 3175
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "14P", "14L", "14R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R", "24P", "24L", "24R"],
        rowLayout: true,
        maxWeight: 16000,
        uldTypes: ["P1P", "AKE"],
        maxUldWeight: 3175
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "34P", "34L", "34R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R", "44P", "44L", "44R"],
        rowLayout: true,
        maxWeight: 14000,
        uldTypes: ["P1P", "AKE"],
        maxUldWeight: 3175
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R"],
        rowLayout: true,
        maxWeight: 12000,
        uldTypes: ["AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R"],
        rowLayout: true,
        maxWeight: 8000,
        uldTypes: ["AKE", "AKH", "AAA"],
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R"],
        rowLayout: true,
        maxWeight: 12000,
        uldTypes: ["P1P", "AKE", "AKH"],
        maxUldWeight: 3175
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R"],
        rowLayout: true,
        maxWeight: 10000,
        uldTypes: ["P1P", "AKE", "AKH"],
        maxUldWeight: 3175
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R", "22P", "22L", "22R"],
        rowLayout: true,
        maxWeight: 8000,
        uldTypes: ["DPE", "AKE", "AKH"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "41P", "41L", "41R", "42P", "42L", "42R"],
        rowLayout: true,
        maxWeight: 6000,
        uldTypes: ["DPE", "AKE", "AKH"],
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R"],
        rowLayout: true,
        maxWeight: 5500,
        uldTypes: ["DPE", "AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "41P", "41L", "41R"],
        rowLayout: true,
        maxWeight: 4000,
        uldTypes: ["DPE", "AKE"],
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "21P", "21L", "21R", "22P", "22L", "22R"],
        rowLayout: true,
        maxWeight: 3500,
        uldTypes: ["AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "41P", "41L", "41R"],
        rowLayout: true,
        maxWeight: 2500,
        uldTypes: ["AKE"],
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R"],
        rowLayout: true,
        maxWeight: 8000,
        uldTypes: ["AKE", "AKH"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R"],
        rowLayout: true,
        maxWeight: 6000,
        uldTypes: ["AKE", "AKH"],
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
    listed: false,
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
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R", "21P", "21L", "21R", "22P", "22L", "22R", "23P", "23L", "23R"],
        rowLayout: true,
        maxWeight: 10000,
        uldTypes: ["AKE", "AKH", "AAA"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R", "33P", "33L", "33R", "41P", "41L", "41R", "42P", "42L", "42R", "43P", "43L", "43R"],
        rowLayout: true,
        maxWeight: 8000,
        uldTypes: ["AKE", "AKH", "AAA"],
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
    listed: false,
    maxPayload: 13500,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R"],
        maxWeight: 10000,
        uldTypes: ["AKE", "DQF"],
        maxUldWeight: 1588
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11P", "11L", "11R", "12P", "12L", "12R"],
        rowLayout: true,
        maxWeight: 1800,
        uldTypes: ["AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R"],
        rowLayout: true,
        maxWeight: 1200,
        uldTypes: ["AKE"],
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
    listed: false,
    maxPayload: 15000,
    sections: {
      mainDeck: {
        name: "Main Deck",
        positions: ["1L", "1R", "2L", "2R", "3L", "3R", "4L", "4R", "5L", "5R"],
        maxWeight: 11000,
        uldTypes: ["AKE", "DQF"],
        maxUldWeight: 1588
      },
      forwardHold: {
        name: "Forward Lower Hold",
        positions: ["11P", "11L", "11R", "12P", "12L", "12R", "13P", "13L", "13R"],
        rowLayout: true,
        maxWeight: 2000,
        uldTypes: ["AKE"],
        maxUldWeight: 1588
      },
      aftHold: {
        name: "Aft Lower Hold",
        positions: ["31P", "31L", "31R", "32P", "32L", "32R"],
        rowLayout: true,
        maxWeight: 1500,
        uldTypes: ["AKE"],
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

// `kind` says how a unit is carried. A pallet fills a whole row of a lower hold (one "P" position);
// a container is half the width, two of them fill a row (the "L" and "R" positions).
// `active` marks the refrigerated units (a RAP on the main deck, an RKN in a hold). They are never
// picked at random: a shipment that needs them (frozen goods) gets them. Their tare, gross limit and
// volume are rough figures for review, not a manufacturer's.
// `volume` is the usable cargo volume in m3 (what fits inside the contour, not the bounding box).
// These are round numbers meant for review, not manufacturer figures. A bulk position has no
// fixed size: the generator scales it to the hold's weight limit (see uldVolume).
export const ULD_TYPES = {
  PMC: { name: "PMC Pallet", tare: 110, maxGross: 6800, kind: "pallet", volume: 16.0, dimensions: "318x244x244 cm" },
  PAG: { name: "PAG Pallet", tare: 95, maxGross: 6800, kind: "pallet", volume: 15.0, dimensions: "318x224x244 cm" },
  PLA: { name: "PLA Pallet", tare: 120, maxGross: 6800, kind: "pallet", volume: 18.0, dimensions: "318x244x305 cm" },
  PGA: { name: "PGA Pallet", tare: 140, maxGross: 6800, kind: "pallet", volume: 32.0, dimensions: "606x244x244 cm" },
  AMJ: { name: "AMJ Container", tare: 150, maxGross: 6033, kind: "container", volume: 17.0, dimensions: "318x244x244 cm" },
  DQF: { name: "DQF Container", tare: 85, maxGross: 1588, kind: "container", volume: 3.9, dimensions: "153x156x163 cm" },
  P1P: { name: "P1P Pallet (lower deck)", tare: 100, maxGross: 3175, kind: "pallet", volume: 9.5, dimensions: "318x224 cm base (125x88 in), lower deck contour" },
  AKC: { name: "AKC Container (LD1 size)", tare: 70, maxGross: 1588, kind: "container", volume: 4.9, dimensions: "228x156x163 cm" },
  DPE: { name: "DPE Container (LD2 size)", tare: 55, maxGross: 1225, kind: "container", volume: 3.4, dimensions: "119x156x163 cm" },
  AKE: { name: "AKE Container (LD3 size)", tare: 75, maxGross: 1588, kind: "container", volume: 4.3, dimensions: "153x156x163 cm" },
  AKH: { name: "AKH Container (LD3 half size)", tare: 55, maxGross: 1134, kind: "container", volume: 3.0, dimensions: "153x156x114 cm" },
  AAA: { name: "AAA Container (LD1 size)", tare: 75, maxGross: 1588, kind: "container", volume: 4.9, dimensions: "228x156x163 cm" },
  RAP: { name: "RAP Active Reefer Pallet", tare: 650, maxGross: 4500, kind: "pallet", volume: 5.0, active: true, dimensions: "318x244 cm base, insulated" },
  RKN: { name: "RKN Active Reefer Container", tare: 330, maxGross: 1500, kind: "container", volume: 2.8, active: true, dimensions: "153x156x163 cm, insulated" },
  BULK: { name: "Bulk/Loose", tare: 0, maxGross: 99999, volume: 12.0, dimensions: "Variable" }
};

(AIRCRAFT_CONFIGS.B77F as any).cgModel = PMDG_777F_CG;
(AIRCRAFT_CONFIGS.B77F as any).fuelCg = PMDG_777F_FUEL;
// How the crew is asked to set the compartment temperatures when chilled cargo is aboard. TO CHECK
// against the FCOM wording; an aircraft without it prints only the first line of the request.
(AIRCRAFT_CONFIGS.B77F as any).cgoTempWording = {
  mainDeck: 'MAIN DECK LOWEST AVBL', forwardHold: 'LWR FWD LOW', aftHold: 'AFT LOW',
  bothHolds: 'LWR FWD + AFT LOW', bulk: 'BULK HEAT OFF'
};
(AIRCRAFT_CONFIGS.B77F as any).cgEnvelope = PMDG_777F_ENVELOPE;
// Dry ice (UN1845) limits, in kg, by group of compartments. Editable. The 777F values are one
// operator's limits, not the manufacturer's: 2,300 kg on the main deck, and up to 500 kg in total
// across the lower deck compartments (the bulk hold is counted with them: assumed, not stated).
// An aircraft without `dryIceLimits` has no dry ice limit check.
(AIRCRAFT_CONFIGS.B77F as any).dryIceLimits = [
  { name: 'Main deck', sections: ['mainDeck'], limit: 2300 },
  { name: 'Lower deck', sections: ['forwardHold', 'aftHold', 'bulk'], limit: 500 }
];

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


/** Aircraft the app offers (see the note at the top of the file). */
export const isListed = (code: string): boolean => AIRCRAFT_CONFIGS[code]?.listed === true;

export const listedAircraft = () =>
  Object.entries(AIRCRAFT_CONFIGS).filter(([, config]) => config.listed === true);
