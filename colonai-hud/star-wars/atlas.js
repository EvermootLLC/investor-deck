const atlas = {
  "systems": [
    {
      "name": "Coruscant",
      "id": "system.01",
      "point": [
        133,
        88
      ],
      "port": null,
      "actor": "Vela Orin",
      "factions": [
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ],
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ]
      ]
    },
    {
      "name": "Corellia",
      "id": "system.02",
      "point": [
        194,
        157
      ],
      "port": "Coronet Spaceport",
      "actor": "Taro Venn",
      "factions": [
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ],
        [
          "Rebel Alliance",
          "Coalition",
          "Participating units and voluntarily committed assets"
        ]
      ]
    },
    {
      "name": "Christophsis",
      "id": "system.03",
      "point": [
        250,
        200
      ],
      "port": null,
      "actor": "Nemi Tor",
      "factions": [
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ],
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ]
      ]
    },
    {
      "name": "Ryloth",
      "id": "system.04",
      "point": [
        231,
        259
      ],
      "port": "Ryloth clinic berth",
      "actor": "Sira Tal",
      "factions": [
        [
          "Rebel Alliance",
          "Coalition",
          "Participating units and voluntarily committed assets"
        ],
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ]
      ]
    },
    {
      "name": "Duro",
      "id": "system.05",
      "point": [
        290,
        124
      ],
      "port": null,
      "actor": "Joren Voss",
      "factions": [
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ],
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ]
      ]
    },
    {
      "name": "Brentaal",
      "id": "system.06",
      "point": [
        71,
        105
      ],
      "port": null,
      "actor": "Ilo Ren",
      "factions": [
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ],
        [
          "Rebel Alliance",
          "Coalition",
          "Participating units and voluntarily committed assets"
        ]
      ]
    },
    {
      "name": "Eriadu",
      "id": "system.07",
      "point": [
        53,
        165
      ],
      "port": null,
      "actor": "Dax Korr",
      "factions": [
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ],
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ]
      ]
    },
    {
      "name": "Sullust",
      "id": "system.08",
      "point": [
        93,
        216
      ],
      "port": null,
      "actor": "Pella Nox",
      "factions": [
        [
          "Rebel Alliance",
          "Coalition",
          "Participating units and voluntarily committed assets"
        ],
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ]
      ]
    },
    {
      "name": "Kessel",
      "id": "system.09",
      "point": [
        273,
        45
      ],
      "port": "Kessel mine landing facility",
      "actor": "Varo Kes",
      "factions": [
        [
          "Pyke Syndicate",
          "Syndicate",
          "Syndicate-controlled assets and contractual networks"
        ],
        [
          "Galactic Empire",
          "Government",
          "Host-assigned sectors; record actual control per port"
        ]
      ]
    },
    {
      "name": "Savareen",
      "id": "system.10",
      "point": [
        300,
        85
      ],
      "port": "Savareen refinery landing site",
      "actor": "Nira Sol",
      "factions": [
        [
          "Pyke Syndicate",
          "Syndicate",
          "Syndicate-controlled assets and contractual networks"
        ],
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ]
      ]
    },
    {
      "name": "Bespin",
      "id": "system.11",
      "point": [
        45,
        271
      ],
      "port": "Cloud City landing platform",
      "actor": "Eris Vale",
      "factions": [
        [
          "Cloud City administration",
          "Municipal government",
          "Cloud City platforms and facilities on Bespin"
        ],
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ]
      ]
    },
    {
      "name": "Tatooine",
      "id": "system.12",
      "point": [
        308,
        300
      ],
      "port": "Mos Eisley docking bay",
      "actor": "Ralo Fen",
      "factions": [
        [
          "Bounty Hunters’ Guild",
          "Guild",
          "Guild contracts, access and professional standing"
        ],
        [
          "Pyke Syndicate",
          "Syndicate",
          "Syndicate-controlled assets and contractual networks"
        ]
      ]
    }
  ],
  "routes": [
    {
      "name": "Corellian Run",
      "id": "route.01",
      "kind": "Trade corridor span",
      "a": 0,
      "b": 1,
      "use": "Core cargo interchange",
      "nav": "Commercial chart and a computed sequence of jumps.",
      "authority": "At Corellia, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Corellian Run",
      "id": "route.02",
      "kind": "Trade corridor span",
      "a": 1,
      "b": 2,
      "use": "Core-to-rim freight",
      "nav": "Validate intermediate fixes and refueling availability.",
      "authority": "At Christophsis, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Corellian Run",
      "id": "route.03",
      "kind": "Trade corridor span",
      "a": 2,
      "b": 3,
      "use": "Ryloth delivery traffic",
      "nav": "Verify approach fix and receiver availability.",
      "authority": "At Ryloth, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Corellian Trade Spine",
      "id": "route.04",
      "kind": "Trade corridor span",
      "a": 1,
      "b": 4,
      "use": "Transfer between Corellian Run and Duro traffic",
      "nav": "Load the Spine chart at Corellia; confirm destination traffic.",
      "authority": "At Duro, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Perlemian Trade Route",
      "id": "route.05",
      "kind": "Trade corridor span",
      "a": 0,
      "b": 5,
      "use": "Connect Coruscant freight to the Brentaal junction",
      "nav": "Select the Perlemian departure and Brentaal arrival fix.",
      "authority": "At Brentaal, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Hydian Way",
      "id": "route.06",
      "kind": "Trade corridor span",
      "a": 5,
      "b": 6,
      "use": "Transfer from the Perlemian corridor toward the Rimma corridor",
      "nav": "Use the Hydian itinerary; validate intermediate stops.",
      "authority": "At Eriadu, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Rimma Trade Route",
      "id": "route.07",
      "kind": "Trade corridor span",
      "a": 6,
      "b": 7,
      "use": "Eriadu interchange to Sullust traffic",
      "nav": "Load Rimma chart and confirm inbound port conditions.",
      "authority": "At Sullust, the host-appointed traffic officer may clear controlled approach. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Kessel extraction to Savareen",
      "id": "route.08",
      "kind": "Depicted journey",
      "a": 8,
      "b": 9,
      "use": "Maelstrom exit followed by onward flight to a refinery",
      "nav": "Resolve the maelstrom exit with suitable navigation data, then plot a separate onward course.",
      "authority": "Mine operator controls departure; refinery operator controls landing. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Bespin supply charter",
      "id": "route.09",
      "kind": "Optional charter",
      "a": 7,
      "b": 10,
      "use": "Optional connection to Cloud City",
      "nav": "Host must supply a viable sequence of jumps and a Cloud City approach.",
      "authority": "Cloud City landing control under office.09 if active. Open transit needs no issuer unless a host restriction applies."
    },
    {
      "name": "Tatooine feeder charter",
      "id": "route.10",
      "kind": "Optional charter",
      "a": 3,
      "b": 11,
      "use": "Optional freight transfer to Mos Eisley",
      "nav": "Acquire a surveyed itinerary, fuel estimate and local landing instructions.",
      "authority": "Mos Eisley bay operator grants a berth. Open transit needs no issuer unless a host restriction applies."
    }
  ]
};
