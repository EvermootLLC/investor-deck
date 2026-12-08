const speciesGuide = {
  "Human": {
    "image": "portraits/human-bust.webp",
    "source": "https://www.starwars.com/databank/lando-calrissian",
    "traits": "Two-armed, bipedal humanoids with varied stature, hair and skin tones.",
    "speech": "Galactic Basic is widespread. Assign additional languages from upbringing."
  },
  "Twi’lek": {
    "image": "portraits/twilek-bust.webp",
    "source": "https://www.starwars.com/databank/twi-lek",
    "traits": "Humanoids with paired head-tails called lekku and varied skin coloration.",
    "speech": "Twi’leki and Galactic Basic are attested. Lekku movements can convey meaning."
  },
  "Jawa": {
    "image": "portraits/jawa-bust.webp",
    "source": "https://www.starwars.com/databank/jawa",
    "traits": "Small humanoids with luminous-looking eyes visible beneath robes. Robes are clothing.",
    "speech": "Jawaese. Trade partners may use a translator or negotiate through gestures."
  },
  "Rodian": {
    "image": "portraits/rodian-bust.webp",
    "source": "https://www.starwars.com/databank/greedo",
    "traits": "Large dark eyes, a tapered snout and paired antennae.",
    "speech": "Rodese and Basic"
  },
  "Sullustan": {
    "image": "portraits/sullustan-bust.webp",
    "source": "https://www.starwars.com/databank/sullustan",
    "traits": "Recorded skin coloration: pale. Recorded eye coloration: black.",
    "speech": "Sullustese"
  },
  "Tusken": {
    "image": "portraits/tusken-bust.webp",
    "source": "https://www.starwars.com/databank/tusken-raiders",
    "traits": "Desert dwellers typically seen in coverings, masks and goggles. These are dress, while underlying anatomy is unconfirmed here.",
    "speech": "Tusken speech and Tusken Sign Language"
  },
  "Duros": {
    "image": "portraits/duros-bust.webp",
    "source": "https://www.starwars.com/databank/duros",
    "traits": "Humanoids with smooth heads, large red eyes and blue or green skin.",
    "speech": "Durese"
  },
  "Pyke": {
    "image": "portraits/pyke-bust.webp",
    "source": "https://www.starwars.com/databank/pyke-syndicate",
    "traits": "Humanoids with narrow faces and elongated heads.",
    "speech": "Basic is attested. Set other language proficiency per character."
  },
  "Ugnaught": {
    "image": "portraits/ugnaught-bust.webp",
    "source": "https://www.starwars.com/databank/ugnaught",
    "traits": "Short humanoids with porcine faces.",
    "speech": "Ugnaught speech and Basic are attested."
  }
};
const planetaryGuide = {
  "Coruscant": {
    "residents": [
      "Human",
      "Twi’lek",
      "Rodian"
    ],
    "culture": "Senatorial district life and multilingual dock guilds",
    "economy": "Government procurement and citywide freight redistribution",
    "government": "Imperial capital administration",
    "resources": "Reclaimed water; precision components; salvage metal",
    "banned": "Forged transit seals; unlicensed surveillance gear",
    "crime": 5,
    "patrol": 18,
    "wings": 4,
    "history": "Coruscant served as the capital of the Old Republic. Its city districts depend on an extensive network of supply ports.",
    "terrain": "cityscape, mountains",
    "body": "Planet",
    "indexed": [],
    "census": {
      "Human": 7850,
      "Twi’lek": 2410,
      "Rodian": 1040
    }
  },
  "Corellia": {
    "residents": [
      "Human",
      "Duros"
    ],
    "culture": "Shipyard apprenticeships and independent spacer households",
    "economy": "Orbital shipbuilding, dry docks and engineering services",
    "government": "Imperial industrial prefecture",
    "resources": "Hull alloy; engine assemblies; recovered ship parts",
    "banned": "Diverted naval components; forged yard passes",
    "crime": 12,
    "patrol": 12,
    "wings": 3,
    "history": "Corellian shipyards helped expand interstellar travel. Under the Empire, those yards built fighters and capital ships.",
    "terrain": "plains, urban, hills, forests",
    "body": "Planet",
    "indexed": [],
    "census": {
      "Human": 5640,
      "Duros": 1970
    }
  },
  "Christophsis": {
    "residents": [
      "Human",
      "Rodian"
    ],
    "culture": "Crystal-cutting cooperatives and relief-depot crews",
    "economy": "Crystal processing and the transfer of rimward freight",
    "government": "Provincial reconstruction council",
    "resources": "Industrial crystal; cut stone; repair salvage",
    "banned": "Unregistered blasting charges; stolen relief stocks",
    "crime": 9,
    "patrol": 6,
    "wings": 1,
    "history": "A Separatist blockade trapped a relief mission here during the Clone Wars. Republic forces later repelled the invasion.",
    "terrain": "Crystalline terrain and cities",
    "body": "Planet",
    "indexed": [],
    "census": {
      "Human": 2940,
      "Rodian": 1360
    }
  },
  "Ryloth": {
    "residents": [
      "Twi’lek",
      "Human"
    ],
    "culture": "Twi’lek households and clinic relief networks",
    "economy": "Clinic supply distribution and local provisioning",
    "government": "Council of local settlements",
    "resources": "Medicinal stocks; stone; cistern water",
    "banned": "Diverted bacta; forged clinic release orders",
    "crime": 8,
    "patrol": 4,
    "wings": 1,
    "history": "Separatist forces blockaded and invaded the Twi’lek homeworld during the Clone Wars.",
    "terrain": "mountains, valleys, deserts, tundra",
    "body": "Planet",
    "indexed": [
      "Twi’lek"
    ],
    "census": {
      "Twi’lek": 5470,
      "Human": 1530
    }
  },
  "Duro": {
    "residents": [
      "Duros",
      "Human"
    ],
    "culture": "Duros navigators and orbital repair crews",
    "economy": "Navigation services and orbital maintenance",
    "government": "Orbital station compact",
    "resources": "Survey charts; reclaimed alloys; repair components",
    "banned": "Counterfeit star charts; stolen transponders",
    "crime": 7,
    "patrol": 7,
    "wings": 2,
    "history": "Duro is the homeworld of the Duros.",
    "terrain": "Environment unspecified here",
    "body": "Planet",
    "indexed": [
      "Duros"
    ],
    "census": {
      "Duros": 3680,
      "Human": 920
    }
  },
  "Brentaal": {
    "residents": [
      "Human",
      "Duros"
    ],
    "culture": "Caravan brokers and customs-house families",
    "economy": "Transshipment between the Perlemian Trade Route and Hydian Way",
    "government": "Merchant council with delegated customs officers",
    "resources": "Bonded stores; fuel reserves; route charts",
    "banned": "Untaxed bonded freight; falsified cargo manifests",
    "crime": 6,
    "patrol": 9,
    "wings": 2,
    "history": "Brentaal links the Perlemian Trade Route and the Hydian Way.",
    "terrain": "Orbital trade junction",
    "body": "System",
    "indexed": [],
    "census": {
      "Human": 4550,
      "Duros": 1750
    }
  },
  "Eriadu": {
    "residents": [
      "Human",
      "Sullustan"
    ],
    "culture": "Sector administrators and convoy quartermasters",
    "economy": "Convoy staging and sector requisitions",
    "government": "Imperial sector command",
    "resources": "Refined fuel; depot provisions; replacement parts",
    "banned": "Unlicensed military stores; classified shipping orders",
    "crime": 4,
    "patrol": 16,
    "wings": 3,
    "history": "Grand Moff Tarkin maintained a secure compound here at the dawn of the Empire, making Eriadu an important Imperial stronghold.",
    "terrain": "cityscape",
    "body": "Planet",
    "indexed": [],
    "census": {
      "Human": 3050,
      "Sullustan": 950
    }
  },
  "Sullust": {
    "residents": [
      "Sullustan",
      "Human"
    ],
    "culture": "Sullustan engineering crews and underground settlements",
    "economy": "Industrial fabrication and supply charters",
    "government": "Municipal industrial directorate",
    "resources": "Geothermal energy; ore; machined parts",
    "banned": "Stolen industrial tooling; unregistered detonators",
    "crime": 7,
    "patrol": 8,
    "wings": 2,
    "history": "Republic and Separatist fleets fought near the Sullustan homeworld during the Clone Wars.",
    "terrain": "mountains, volcanoes, rocky deserts",
    "body": "Planet",
    "indexed": [
      "Sullustan"
    ],
    "census": {
      "Sullustan": 5720,
      "Human": 780
    }
  },
  "Kessel": {
    "residents": [
      "Pyke",
      "Human"
    ],
    "culture": "Mine crews and syndicate overseers",
    "economy": "Extraction and shipment of spice and raw coaxium",
    "government": "Syndicate concession administration",
    "resources": "Spice; raw coaxium; mining equipment",
    "banned": "Unmanifested coaxium; stolen mining consignments",
    "crime": 26,
    "patrol": 9,
    "wings": 1,
    "history": "The Pyke Syndicate controlled mining operations here. Enslaved workers extracted spice and coaxium for offworld shipment.",
    "terrain": "Mining districts",
    "body": "Planet",
    "indexed": [],
    "census": {
      "Pyke": 1890,
      "Human": 2610
    }
  },
  "Savareen": {
    "residents": [
      "Human",
      "Pyke"
    ],
    "culture": "Coastal settlements and refinery crews",
    "economy": "Small-port refining and fuel handling",
    "government": "Coastal settlement assembly",
    "resources": "Coaxium feedstock; refined fuel; marine supplies",
    "banned": "Unsealed raw coaxium; counterfeit refinery certificates",
    "crime": 16,
    "patrol": 3,
    "wings": 0,
    "history": "Smugglers used an abandoned refinery on the Pnakotic coast to process material carried from Kessel.",
    "terrain": "Coastal settlements",
    "body": "Planet",
    "indexed": [],
    "census": {
      "Human": 1420,
      "Pyke": 380
    }
  },
  "Bespin": {
    "residents": [
      "Human",
      "Ugnaught"
    ],
    "culture": "Cloud City platform residents and Ugnaught engineering crews",
    "economy": "Atmospheric gas extraction and platform servicing",
    "government": "Cloud City municipal administration",
    "resources": "Atmospheric gases; gas canisters; platform machinery",
    "banned": "Unlicensed gas canisters; forged landing permits",
    "crime": 6,
    "patrol": 6,
    "wings": 1,
    "history": "Mining settlements developed in Bespin’s habitable atmospheric layer. The Empire later occupied Cloud City during the Galactic Civil War.",
    "terrain": "Gas giant atmosphere and floating facilities",
    "body": "Gas giant",
    "indexed": [],
    "census": {
      "Human": 3060,
      "Ugnaught": 1940
    }
  },
  "Tatooine": {
    "residents": [
      "Jawa",
      "Tusken",
      "Human"
    ],
    "culture": "Moisture-farming households, Jawa sandcrawler traders and Tusken desert communities",
    "economy": "Moisture farming, salvage exchange and docking services",
    "government": "Local port operators under Hutt influence",
    "resources": "Water; droid salvage; scrap metal",
    "banned": "Stolen moisture vaporators; counterfeit docking chits",
    "crime": 22,
    "patrol": 3,
    "wings": 0,
    "history": "Hutt power shaped the ports of this desert world. Moisture farmers worked beyond the settlements while smugglers used Mos Eisley as a base.",
    "terrain": "desert",
    "body": "Planet",
    "indexed": [
      "Jawa",
      "Tusken"
    ],
    "census": {
      "Jawa": 1460,
      "Tusken": 2120,
      "Human": 3420
    }
  }
};
