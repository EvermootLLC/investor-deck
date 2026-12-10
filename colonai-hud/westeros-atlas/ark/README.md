# ARK | Living Social Structures

The Westeros atlas reads a versioned SQLite world database. The observation route is `/investor-deck/colonai-hud/westeros-atlas/`. The original production Westeros route is a separate application.

## Inspect the succession

Choose **The succession of Winterfell** and **Objective world**. The clock advances one scenario hour every five seconds. The opening state is available in **Inspect time** after the clock advances. **Return to live** follows the current clock. Closing the browser preserves the session in that browser profile. An unpaused session catches up to elapsed wall time on return.

| Hour | Objective change | Knowledge |
| --- | --- | --- |
| 00 | Eddard holds Winterfell and the northern wardenship. The garrison controls the castle. The household owns its grain. | Sansa, Robb and Jon have earlier evidence of Eddard being alive. |
| 02 | Eddard dies in the capital. Robb inherits the hereditary title and leads House Stark. Bran moves to first in the remaining order. The wardenship becomes vacant. | Sansa and the court scribe witness the death. |
| 03–05 | The court dispatches a raven and a corroborating courier. | Robb hears an outdated traveler’s account and records a provisional inference. |
| 06–08 | The raven reaches Luwin. He reads the sealed account to Robb. The household then recognizes Robb, and the garrison answers to him. | Luwin learns at H+06 and Robb at H+07. His earlier evidence remains inspectable. |
| 10–12 | The storekeeper issues two of forty sacks under the existing mandate. The household produces an illustrative batch of sixteen loaves. | The succession creates no transfer of grain ownership or physical custody. |
| 14–16 | The Castle Black relay arrives. The corroborating court letter reaches Winterfell. | Jon learns at H+14. Robb receives corroboration at H+15. Daenerys receives no report. |

Switch **Perspective** at H+04, H+07 or H+14 to compare what each character has acquired. The character view exposes personal evidence and accessible transmissions. Selecting a place or person in this view queries evidence associated with that selection. The chronological selector operates independently of run control.

## Database and projections

* **westeros.sqlite** contains the complete input SQLite tables, all 747 extended register rows, stable entity IDs, typed predicates, provenance, the opening configuration and the complete alternate succession ledger. Historical collections expose cross-era reference records separately from the live court.
* **build.py** copies the source database, records both input hashes, extends recognized entities and compiles deterministic world rules into ordered receipts. It uses the existing identifiers for houses, people, locations, faiths and cultures. The compiler creates new identifiers for demonstrated titles, physical lots, mandates, transmissions and memories.
* **event** records the configuration, effective scenario hour, sequence within that hour, module, cause, actor and location. In this demonstration, occurrence and effective time coincide for each individual receipt. Later recognition, dispatch, receipt and learning are separate events.
* **fact** stores either an entity-valued directed edge or a scalar property. Its stable ID includes the configuration, subject, predicate, object or value, and originating event. **termination** identifies the ending receipt in its own branch. Parent records remain valid when inspecting the parent configuration. Historical intervals start inclusively and end exclusively.
* **report** relates content, sender, recipient, channel, origin, destination, dispatch and delivery. **evidence** records the individual observer, subject, claim, evidentiary basis, confidence description, observed event and acquired event. A communicated claim retains the source observation time and the recipient’s later learning time.
* **project.mjs** reads SQLite using the locally bundled sql.js 1.13.0 WebAssembly distribution. At a selected hour it resolves configuration ancestry, active intervals, causal records, before/after deltas and delivered evidence. Character projections exclude objective facts, world events and global deltas. The atlas intentionally includes omniscient inspection, so browser-local filtering is an interface boundary. A private multiplayer host would enforce authorization before delivery.
* **clock.mjs** persists one session per configuration in IndexedDB. The world clock and newly reached event receipts commit in the same read/write transaction. Receipt keys contain configuration, run ID and event ID. Restart creates a fresh run. Historical inspection, navigation, lens changes and map operations do not write to the session. The lifecycle timer may advance independently while an observer reads historical information.
* **cartography.mjs**, the graphs, records and inspector consume the same effective facts. The northern pin displays the current head of House Stark. Dynastic colors use the active leader. Communication markers consume dispatched routes and travel durations. Map geometry and illustrative terrain remain in the Phase 1 atlas coordinate system.

## Configuration and provenance

The opening court is an approximate 298 AC snapshot before Jon Arryn’s death. The source register includes genealogy across lifetimes and multiple narrative configurations. The compiler excludes alternate-only identities and later marriage and endorsement edges from the active court. Ancestry remains available for deceased people. Publicly recognized parentage and biological parentage are distinct predicates. Historical collections retain their originating record text and can contain later-era information.

The flagship demonstration branches from this court. Eddard and Sansa are in King’s Landing, Jon is a guest at Castle Black, Robert is sovereign and Jon Arryn is Hand. The death, journeys, household recognition and provisioning timings are authored. This alternate chronology does not replay the novel’s sequence of appointments, arrests or declarations of kingship.

The hereditary rule chooses the first living eligible person in the configuration’s priority list. It closes the incumbent’s holding, records Robb’s succession and updates the remaining ranks. The configured northern wardenship requires a new appointment by the crown. Legal ownership, physical custody, castle control, administrative jurisdiction and recognition use different predicates. Geographic grouping supplies no legal right to property.

## Coverage and boundaries

The database includes 19 extended collections and preserves the separate relief branches, office mandates, observations and resource transactions. Those older relief records are available in **AION → Historical collections**. The succession watch uses its own events and inventories. The compiler is the reference world-rule host for this recorded scenario. The browser dispatches its durable receipts as time advances. A remote AMP host, multi-user synchronization and a general autonomous political simulator are outside this release.

The current scenario supplies office succession rules for Winterfell and the northern wardenship. Other modeled offices retain their recorded holder or lack an incumbent record. Missing holdings, personal religious affiliations and claims remain unrecorded. Census values, court miniatures, exact itineraries, provisioning quantities, report reliability and some interpersonal alignments are illustrative. There is no probability calibration behind qualitative evidence labels. Regional tradition does not determine an individual’s beliefs. The current institutional graph models a limited set of executive, council and household relationships.

Cartography covers the established geographic atlas. Supply routes and military presence are representative. The communications layer animates authored routes at scenario-clock resolution. Shipbuilding, nationwide commodity markets and an army command simulator are outside this scenario. A character’s public and private statements have distinct record types where modeled. This release does not supply a separate private agenda or a complete evidentiary history for every resident.

## Reproduce and validate

From the atlas directory, use a Python environment with openpyxl for compilation. The two input paths must identify the supplied extended versions. The source manifest in the database stores their SHA-256 hashes. Rebuilding requires the Phase 1 atlas asset register for heraldry and seat coordinates.

```sh
python ark/build.py /path/to/source.sqlite /path/to/extended.xlsx /tmp/westeros-rebuilt.sqlite
cmp /tmp/westeros-rebuilt.sqlite ark/westeros.sqlite
node ark/tests/scenario.cjs
python ark/tests/browser.py
```

The Node test uses the bundled WebAssembly reader, verifies SQLite integrity, and checks every hour from opening through completion. The browser test starts a local static server and uses Playwright WebKit at desktop and iPhone dimensions. Set `ATLAS_TEST_URL` to exercise the deployed site. Safari hardware performance and device-specific browser storage behavior require a physical-device run.

## Reference material

[ARK architecture](https://github.com/EvermootLLC/amp-preview/tree/main/ark) · [Execution evidence contract](https://github.com/EvermootLLC/amp-preview/blob/main/evidence/execution-traces/capture-contract.md) · [Westeros source collection](https://github.com/EvermootLLC/amp-preview/tree/main/world-databases/Game%20of%20Thrones) · [sql.js](https://github.com/sql-js/sql.js/releases/tag/v1.13.0)

## Realms, subrealms and geographic territories

The default realm map includes the nine Westerosi kingdom-tier divisions and all nine Free Cities. Selecting a Westerosi realm opens a link to its subrealms. The atlas treats the Iron Throne as the empire-equivalent political parent. These ranks are cartographic conventions for the opening configuration. A Free City has its own polity and has no Iron Throne parent.

The subrealm view represents 38 illustrative duchy-equivalent jurisdictions by their seats. The physical territory view contains 38 separately identified regions, including the Wolfswood, Red Lands, White Knife, Andalos and Disputed Lands. Its geometry is built independently of realm masks. Neither physical containment nor a district polygon creates a property, custody or control relationship. Exact inland boundaries and the extents around Essosi cities are schematic.

The district register lives in SQLite. Rebuilding also requires NumPy, Pillow and SciPy. The compiler writes the three selectable masks into separate channels of districts.png. WebGL shading and map picking read the same mask. Tapping Locate focuses and inspects a district even when its label is suppressed at small map scales.
